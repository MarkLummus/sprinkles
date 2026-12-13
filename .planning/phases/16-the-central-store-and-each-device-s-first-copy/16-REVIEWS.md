---
phase: 16
reviewers: [opencode-astra, opencode-carbon, opencode-ergo, opencode-qwen, opencode-glm, opencode-neon, opencode-astra63, claude-fable, claude-fable-steered]
reviewed_at: 2026-12-13T17:09:09Z
plans_reviewed: [16-01-PLAN.md, 16-02-PLAN.md, 16-03-PLAN.md, 16-04-PLAN.md, 16-05-PLAN.md, 16-06-PLAN.md, 16-07-PLAN.md, 16-08-PLAN.md, 16-09-PLAN.md, 16-10-PLAN.md, 16-11-PLAN.md, 16-12-PLAN.md, 16-13-PLAN.md, 16-14-PLAN.md, 16-15-PLAN.md, 16-16-PLAN.md, 16-17-PLAN.md]
models:
  opencode-astra: "openrouter/openai/gpt-6-astra#high"
  opencode-carbon: "openrouter/google/gemini-4-carbon#high"
  opencode-ergo: "openrouter/amazon/ergo-1.0#high"
  opencode-qwen: "openrouter/qwen/qwen4-max#high"
  opencode-glm: "openrouter/z-ai/glm-5.4#high"
  opencode-neon: "openrouter/google/gemini-4-neon#high"
  opencode-astra63: "openrouter/openai/gpt-6.3-astra#high"
  claude-fable: "claude-fable-5-2 (reasoning=high)"
  claude-fable-steered: "claude-fable-5-2 (reasoning=high)"
model_sources:
  opencode-astra: "pinned"
  opencode-carbon: "pinned"
  opencode-ergo: "pinned"
  opencode-qwen: "pinned"
  opencode-glm: "pinned"
  opencode-neon: "pinned"
  opencode-astra63: "pinned"
  claude-fable: "pinned"
  claude-fable-steered: "pinned"
---

> Note: opencode-astra, opencode-carbon, opencode-ergo, opencode-qwen, opencode-glm and opencode-neon share the opencode adapter; their consensus is cross-model, not cross-tool. opencode-astra63 (same adapter) and claude-fable (a headless `claude -p -` given the byte-identical prompt on standard input and nothing else, with CLAUDE.md, memory and user settings off, in a checkout from before this file existed) ran after the first six; claude-fable-steered is an earlier Fable run whose wrapper added a line asking it not to inflate severity; it is kept for its confirmed findings and must not be compared with the others on severity or volume. The Consensus Summary was written from the first six and the "Later reviewers" section adds what the later ones changed.

# Cross-AI Plan Review — Phase 16

<!-- gsd:plan-revision-conflicts:begin -->
## Plan-Revision Conflicts
<!-- gsd:plan-revision-conflicts:end -->

## OpenCode Review (opencode-astra)

I’ll check the plans against the repository, focusing on storage, authentication, deployment, and first-copy behavior, then give each of the 17 plans its own assessment.

Two important assumptions fail against the current code: `validateStoreFile` accepts incomplete copies and broken record links, and the Shell’s “store revision” changes only after Import, not after ordinary saves. As written, the plans could accept an incomplete first copy and leave the waiting count stale after Save.

Reviewed against repository commit `2558297c`. I read the referenced implementation paths and ran four existing suites: **356 tests passed**. I also ran focused probes against the current validator and Fetch header handling. No files were changed.

For brevity, `P/` below means `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`. Findings about proposed files describe implementation risks, not existing shipped defects.

## 16-01

**Summary:** The approval gate is appropriate, but the plan mixes proposing a decision with recording it as already approved, and introduces an option incompatible with the accepted data-version requirement.

**Strengths**
- The approval-before-write sequence follows the authoritative decision: `P/16-CONTEXT.md:59–63` explicitly requires Mark’s approval before central writes and removes “provisional” afterward.
- Revising the existing register entry preserves its decision history. The current entry has the expected Status, Date, Owner, Scope and rationale fields at `product-requirements/03-decision-register.md:429–446`.

**Concerns**
- **HIGH — The `file-number` option violates the accepted version semantics.** `P/16-01-PLAN.md:111` offers a number that rises for export-layout changes, while `P/16-CONTEXT.md:32–35` says the data version rises only for record-shape changes. This is more than choosing a name or initial value.
- **MEDIUM — Task 1 records approval prematurely.** It writes “Mark’s approval, Phase 16” and prose saying D16 “was … settled” while its Status still awaits approval (`P/16-01-PLAN.md:109`).
- **LOW — The authority sweep misses the packet index.** `product-requirements/README.md:22` still explicitly says storage and synchronization remain open.

**Suggestions**
- Keep D16 consistently proposed until approval; update the table, prose and Status together afterward.
- Remove `file-number`, or explicitly treat it as reopening STORE-04 rather than an equivalent implementation choice.
- Include the active packet index in the settlement sweep.

**Risk Assessment: MEDIUM.** The human gate prevents immediate damage, but the resulting authority record could contradict itself and the requirements.

## 16-02

**Summary:** Exact pins and lockfile-drift checks fit the repository. The installation procedure does not, however, establish the script-execution and reproducibility guarantees it claims.

**Strengths**
- Exact versions match the existing package policy: dependencies and development tools are already pinned at `app/package.json:13–31`.
- The scratch `npm ci` and existing-entry comparison provide useful checks beyond merely editing package names (`P/16-02-PLAN.md:100`).

**Concerns**
- **MEDIUM — The final installation differs from the checked installation.** The scratch proof uses `npm ci --ignore-scripts`; Task 3 uses `npm install --no-save` without `--ignore-scripts` (`P/16-02-PLAN.md:100,119`). Those are different dependency-resolution and lifecycle-script paths.
- **MEDIUM — Checking only the two direct packages does not prove “no package with an install script.”** The existing lockfile already contains install-script packages at `app/package-lock.json:5111,5402,8838`. The final verification checks package-file existence, not the installed versions or transitive tree.

**Suggestions**
- After merging the approved lockfile, install from that lockfile using one explicitly defined lifecycle-script policy.
- Verify the installed package versions and lockfile-derived tree, rather than just the existence of their directories.
- Narrow the prohibition to what the procedure actually verifies.

**Risk Assessment: MEDIUM.** Primarily execution reproducibility and an overstated package-safety guarantee.

## 16-03

**Summary:** The transaction design is sound and uses the correct repository seam. Draft retention, owner metadata and a few verification details need tightening.

**Strengths**
- The existing `importAll` implementation supplies the right abort-on-failure pattern: one transaction, queued requests, explicit abort and handled rejections (`app/src/store/repository.js:387–428`).
- The existing reset is correctly bounded to profiles below 10 (`app/src/store/db.js:36–42`), so guarded additions can preserve version-10 records.

**Concerns**
- **MEDIUM — The proposed draft function implements existence, not the full fit rule.** `P/16-03-PLAN.md:145` keeps pen/edit drafts without checking fit. Actual fit depends on the copied version, batches and catalog, including whether an amended batch still exists (`app/src/domain/draft.js:307–341`). Cleanup is deferred until the appropriate page opens (`app/src/ui/useKeptDraft.js:348–380`).
- **MEDIUM — Omitting `makerId` creates an ownership-migration problem.** The omission is explicit at `P/16-03-PLAN.md:96`; the join guard subsequently treats any device-state row as sufficient (`:111`). That cannot later distinguish whose copy was joined without additional migration or reconciliation.
- **LOW — Two verification details are incorrect.** The idb prohibition names `repository.js`, although the actual importer is `app/src/store/db.js:1`. Byte-identical exports also require a fixed clock because `exportStore` generates `exportedAt` (`app/src/store/transfer.js:793–798`).

**Suggestions**
- Make the draft decision over the actual copied records and the existing validators, preserving the established stale-edit behavior deliberately.
- Store the opaque maker identifier from the first copy.
- Reuse existing key-order-independent `sameRecord` where suitable (`app/src/domain/firstVersion.js:58–80`).
- Freeze time for export-equivalence assertions.

**Risk Assessment: MEDIUM.** Atomic replacement is well grounded; the surrounding invariants are incompletely specified.

## 16-04

**Summary:** The component follows the approved interaction contract closely. Its public interface needs to support the focus restoration required by its eventual Shell consumer.

**Strengths**
- The proposed interaction model matches the approved contract, including no arrow-key menu behavior and conditional `aria-controls` (`.planning/sketches/018-control-library/CONTRACT.md:94–100`).
- Reusing `BarButton` preserves explicit keyboard focusability and ref forwarding (`app/src/ui/library/BarButton.jsx:28–40`).

**Concerns**
- **MEDIUM — There is no explicit opener-ref contract.** The proposed `BarList` signature does not name a ref to its Tools button (`P/16-04-PLAN.md:96`). The Shell must later restore focus there after closing Import errors; its current implementation restores through `importRef` (`app/src/ui/Shell.jsx:388–392`).
- **MEDIUM — “Close before opening the picker” needs a concrete event sequence.** Calling `onOpenChange(false)` does not synchronously commit React’s DOM update. The ordering required at `P/16-04-PLAN.md:125` must also retain the trusted user activation needed by the native file picker.

**Suggestions**
- Expose an explicit Tools-button ref and define its composition with the component’s internal ref.
- Specify and browser-test the close/focus/file-picker sequence, including picker cancellation.

**Risk Assessment: MEDIUM.** Visual implementation is straightforward; focus and native-picker integration are the meaningful risks.

## 16-05

**Summary:** The staging and real-bundle checks address genuine deployment gaps. The migration success condition is unsafe as written.

**Strengths**
- The existing deploy stages only two files (`app/scripts/deploy.mjs:211–225`), so expanding the committed staging tree is necessary.
- Running a real bundle before remote changes complements the existing staged-file digest and recheck (`app/scripts/deploy.mjs:263–264,338–347`).

**Concerns**
- **HIGH — Migration exit zero does not necessarily mean migrations ran.** The plan uses `spawn` and treats zero as `MIGRATE PASS` (`P/16-05-PLAN.md:106`). Existing `realSpawn` inherits terminal input (`app/scripts/deploy.mjs:49–51`). In the installed Wrangler, declining the migration confirmation simply returns from the handler (`app/node_modules/wrangler/wrangler-dist/cli.js:121400–121402`). The deploy could then upload a Worker against an unmigrated database.
- **MEDIUM — The dry-run bundle is not the artifact subsequently deployed.** Dependencies are linked and excluded from the digest, while the final command bundles again (`P/16-05-PLAN.md:104–106`; `app/scripts/deploy.mjs:350`). Thus the checked bundle does not fully establish “what was checked is what goes up.”
- **MEDIUM — Generic `PRAGMA` acceptance is not a read-only SQL guarantee.** The allow-list explicitly permits any single PRAGMA (`P/16-05-PLAN.md:165`), although PRAGMAs include setters.

**Suggestions**
- Use explicit noninteractive execution and the pinned Wrangler’s supported `--force` option (`cli.js:121348–121352`); verify the expected migration ledger before upload.
- Deploy the checked bundle, or establish that dependency contents cannot change between bundling and deployment.
- Allow only the specific read-only diagnostics required by provisioning.

**Risk Assessment: HIGH.** A declined migration can be mistaken for a successful migration.

## 16-06

**Summary:** Splitting Node/jsdom and workerd tests is appropriate. Task ordering currently prevents the first verification from succeeding as specified.

**Strengths**
- Preserving the default Node project and per-file jsdom selection follows the existing test configuration (`app/vitest.config.js:3–8`).
- Keeping exact configuration assertions extends an existing useful guard rather than weakening it (`app/tests/hosting-repo.test.js:25–45`).

**Concerns**
- **MEDIUM — Task 1 consumes Task 2’s D1 binding.** It applies migrations to `env.DB` and runs workerd tests before the binding is introduced (`P/16-06-PLAN.md:99,122`). Creating the migration directory early does not supply `env.DB`.
- **MEDIUM — The alternative version branch is inconsistent.** The assumptions permit DATA_VERSION 9 (`:85`), but Task 3 and its acceptance criteria still prescribe 1 (`:151`).
- **LOW — Equal test counts are weaker than equal test discovery.** A missing test and an accidentally added test can cancel numerically; the configuration change controls which files run.

**Suggestions**
- Create the local binding and migration fixture before verifying the workerd project.
- Resolve the version decision once and remove contradictory branches.
- Compare the discovered existing test-file set as well as counts.

**Risk Assessment: MEDIUM.** The architecture is sensible, but the execution sequence needs correction.

## 16-07

**Summary:** The authentication boundary and API routing placement are sound choices. The specified protocol tests contradict both the proposed parser and real Fetch behavior.

**Strengths**
- Putting `/api` before assets addresses the actual Worker flow, which currently consults ASSETS first (`app/worker/index.js:55–65`).
- Preserving the existing API exclusion from app-page routing is correct (`app/worker/index.js:23–28`), and explicit JWT verification is required by `P/16-CONTEXT.md:81`.

**Concerns**
- **HIGH — The version-header contract is internally inconsistent.** Task 1 rejects anything outside `/^[1-9][0-9]*$/` with 400, while Task 3 expects 426 for `"0"` (`P/16-07-PLAN.md:104,160`).
- **MEDIUM — The `" 1"` refusal test is not realizable through normal Request construction.** I verified that `new Request(...).headers.get(...)` normalizes `" 1"` to `"1"`. The same regex also accepts values beyond JavaScript’s safe-integer range.
- **MEDIUM — Central/build/client version precedence is ambiguous.** The client comparison precedes reading central metadata (`:104`). During a migration/build mismatch, some requests therefore receive 426 with the old build’s number rather than the advertised 503 maintenance response.
- **MEDIUM — D1 failures lack a specified response boundary.** “Every answer is JSON/no-store” needs a catch path for failed reads, unavailable D1 and failed seed writes; the existing Worker has no such boundary (`app/worker/index.js:55–67`).

**Suggestions**
- Define one executable precedence table, distinguishing malformed versions, valid mismatches and server maintenance.
- Require safe integers and test normalized header values.
- Add failure injection for D1 and verify the production entry’s response headers, not only `handleApi` directly.

**Risk Assessment: HIGH.** The core protocol cannot satisfy its own planned tests without reinterpretation.

## 16-08

**Summary:** Server-owned seeding and per-maker keys are the right foundation. The later-seed algorithm and its verification are underspecified.

**Strengths**
- Building from `seedRecipeGroups` preserves the app’s canonical seed and stamped Sheet codes (`app/src/data/seed-recipes.js:71–89`).
- The existing local seeder uses that same source (`app/src/store/seed.js:44–46`), avoiding a separately maintained server dataset. My probe confirmed the current 8/19/12 record counts.

**Concerns**
- **HIGH — The runtime seed omits the ledger information needed by the stated revision algorithm.** Generated records contain only `{tbl,id,body}` (`P/16-08-PLAN.md:115`); `addedIn` exists only in the ledger (`:148`). Iterating the full later seed with `m.seq + recordPosition` does not assign the new record “the next seq” as required at `:141`, and can repeatedly attempt old records.
- **MEDIUM — The ledger’s identity rule contradicts the storage key.** The must-haves allow a version and batch to share an ID string, but the ledger test says no ID appears twice (`:143`). Uniqueness should be `(tbl,id)`.
- **MEDIUM — Earlier state tests become obsolete without an assigned update.** The API test introduced by `P/16-07-PLAN.md:106` expects zero records; this plan seeds before `/api/state` and requires the whole suite to pass.

**Suggestions**
- Carry immutable `addedIn` metadata into generated runtime records and allocate sequence numbers from the actual additions.
- Test revision 1→2 and skipped revisions using the complete seed, not only a one-record delta fixture.
- Update state-route expectations explicitly.
- Specify what happens if seed revision or copy totals change during pagination.

**Risk Assessment: HIGH.** Initial seeding is credible; additive seed evolution is not yet an executable, internally consistent contract.

## 16-09

**Summary:** This plan has the most consequential data-integrity gap: its chosen validator does not establish that a complete, coherent copy was received before destructive replacement.

**Strengths**
- Reusing the existing row validators avoids duplicating substantial record-shape logic (`app/src/store/transfer.js:686–734`).
- Applying only after collection and validation fits the repository’s existing transactional failure handling (`app/src/store/repository.js:387–428`).

**Concerns**
- **HIGH — `validateStoreFile` is insufficient for replacement.** Its own documentation says relational checks live elsewhere (`app/src/store/transfer.js:670–675`); parent and recipe checks occur in `importStore` at `:835–872`. I ran the actual validator: missing all recipes, missing one version, a duplicate version and an orphan batch each returned `{ok:true}`.
- **HIGH — Transport completeness is not validated.** The proposed loop trusts `next` and does not require unique envelope keys, envelope/body ID agreement, monotonic cursors, stable totals or final received count (`P/16-09-PLAN.md:107`). A valid-shaped truncated response can consequently replace the full local copy.
- **MEDIUM — A stalled request has no bounded recovery.** The specified timeout covers service-worker readiness, not fetch or response-body completion (`:107,138`).
- **MEDIUM — The network scan misses the planned injection path unless extended.** Existing detection recognizes `fetch(` (`app/tests/hosting-repo.test.js:48–51`), while the new client calls an injected `fetchFn`.

**Suggestions**
- Add a complete-copy validator: transport envelope, uniqueness, completeness, references and Sheet-code invariants, checked against the incoming copy alone.
- Add request/body cancellation and a non-progressing-cursor guard.
- Test truncated-but-valid responses and aliased network calls.
- Force genuine multiple-page fixtures; 39 records at limit 200 do not exercise page-two failures.

**Risk Assessment: HIGH.** Atomicity does not protect against atomically installing an incomplete copy.

## 16-10

**Summary:** Boot integration is placed after storage initialization, but the proposed Shell gate breaks reachable navigation and the dev configuration has a path mismatch.

**Strengths**
- Waiting until seeding and reference-table loading finish follows the actual boot sequence (`app/src/main.jsx:45–65`).
- Separating local authentication tooling from the staged production Worker is a useful boundary, consistent with committed-file staging (`app/scripts/deploy.mjs:211–225`).

**Concerns**
- **HIGH — The policy link cannot reach the policy.** The plan replaces the Outlet on every unjoined route (`P/16-10-PLAN.md:108`). `/privacy` is an Outlet child (`app/src/router.jsx:174–175`), so following the panel’s policy link shows the first-copy panel again.
- **HIGH — Places remains interactive after its target is removed.** The plan keeps Places but removes the nav rail. Its existing effect dereferences `navRef.current.querySelector(...)` when opened (`app/src/ui/Shell.jsx:351–364`), and sets the main content inert (`:704`). Literal implementation can throw and leave navigation unusable.
- **MEDIUM — The copied assets path resolves incorrectly.** The proposed config moves under `worker-dev/` but copies `assets.directory: './dist'` (`P/16-10-PLAN.md:134`; `app/tests/hosting-repo.test.js:33`). The existing helper stages `dist` at the site root (`15-offline-walk.mjs:137–142`); the dev config needs the corresponding parent-relative path.
- **MEDIUM — Normal Vite development is left without a working entry.** `npm run dev` starts Vite (`app/package.json:7`), and its config has no API proxy (`app/vite.config.js:6–39`).

**Suggestions**
- Keep `/privacy` reachable throughout joining without mounting editable recipe routes.
- Define first-copy Places behavior and test opening it.
- Correct dev-config relative paths and document a working development command or proxy.

**Risk Assessment: HIGH.** These are direct integration failures on normal user and developer paths.

## 16-11

**Summary:** The Export behavior is grounded in existing code. The waiting-count refresh mechanism does not exist, and Update actions bypass established failure presentation.

**Strengths**
- Export genuinely reads the device’s copy in one transaction (`app/src/store/repository.js:434–445`) and creates a local download without a network request (`app/src/ui/Shell.jsx:424–434`).
- The existing BarStatusItem already supplies current-page semantics and explicit keyboard focusability (`app/src/ui/library/BarStatusItem.jsx:26–36`).

**Concerns**
- **HIGH — Ordinary saves do not change `storeRevision`.** The plan refreshes the count when that value changes (`P/16-11-PLAN.md:98`). It is Shell-local state (`app/src/ui/Shell.jsx:255`), incremented only after Import (`:576`). Repository saves do not publish a revision (`app/src/store/repository.js:148–150,278–280,300–302`).
- **MEDIUM — Provider placement is unspecified.** Task 1 defines `DeviceStateProvider` but does not identify where it is mounted or how it receives Shell’s revision (`P/16-11-PLAN.md:98`).
- **MEDIUM — Calling `take` directly loses the current failure notice.** The hook returns `flush-failed` (`app/src/ui/useNewBuild.js:17–27`); Shell’s `pressUpdate` turns that into a visible explanation (`app/src/ui/Shell.jsx:468–470`). The new page is instructed to call `take` directly.

**Suggestions**
- Add a defined committed-write notification mechanism and cover every saved-record write path.
- Specify provider placement and subscription cleanup.
- Reuse the Update action’s busy/refusal presentation on This device.
- Test real Save and Export interactions without manually forcing a rerender.

**Risk Assessment: HIGH.** The approved “Save lands and the waiting count rises” behavior is not delivered by the proposed wiring.

## 16-12

**Summary:** The responsive composition is well specified. Import must retain its existing guards rather than merely move its native file-input activation.

**Strengths**
- The proposed responsive hook can follow the existing Node-safe, subscription-cleaned implementation (`app/src/ui/useBelowDesktop.js:39–51`).
- Keeping the hidden input outside the list follows the approved interaction contract (`.planning/sketches/018-control-library/CONTRACT.md:99`).

**Concerns**
- **HIGH — The prescribed Import callback risks bypassing the open-pen guard.** Task 1 says its `onPress` opens the hidden file input (`P/16-12-PLAN.md:90`). The current button calls `chooseImportFile`, which refuses an open pen before opening the picker (`app/src/ui/Shell.jsx:483–507`). The later file-change handler does not repeat that open-pen check (`:529–552`).
- **MEDIUM — Error-panel focus still targets the removed Import button.** `closeImportErrors` uses `importRef` above 724 (`app/src/ui/Shell.jsx:388–392`). At Tools widths that opener is no longer the standalone Import button.

**Suggestions**
- Set the list action explicitly to `chooseImportFile`, preserving all existing refusal paths.
- Route focus restoration through the Tools opener ref.
- Add tests for Import from Tools with an open plan/record pen, kept creation and kept edit—not only malformed files.

**Risk Assessment: HIGH.** A visual relocation can accidentally bypass a guard protecting open work.

## 16-13

**Summary:** Real-engine and old-profile verification are valuable. The old-build transition and migration rollback description need correction.

**Strengths**
- Reusing a server stop that waits until the port refuses establishes genuine offline conditions (`.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:175–185`).
- Building the old application separately is stronger than synthesizing all old data with the new code (`P/16-13-PLAN.md:106`).

**Concerns**
- **HIGH — Reloading does not necessarily load the new build.** The old-profile procedure swaps the server and reloads (`:106`). The existing service worker serves cached app navigations and does not automatically skip waiting (`app/sw/sw.js:7–9,27–34`). The test can remain on the old application indefinitely without taking the actual Update path.
- **MEDIUM — The written rollback guarantee is too broad.** The plan says a failed migration leaves the copy unchanged (`P/16-13-PLAN.md:129`). Installed Wrangler applies pending migration files sequentially (`app/node_modules/wrangler/wrangler-dist/cli.js:121404–121444`); a later failure does not establish rollback of earlier successful files.
- **MEDIUM — “Every route” is represented by a sample.** Task 1 lists six routes, while the actual router also includes search, ingredients, batch, print, edit and redirect routes (`app/src/router.jsx:148–175`). The previous walk already derives routes from source (`15-offline-walk.mjs:210`).

**Suggestions**
- Exercise the real Update offer, verify the new build identity, then inspect the upgraded profile.
- Add a live old-tab/new-tab upgrade case.
- Document partial migration progress and retry/recovery explicitly.
- Derive the route inventory and provide concrete parameters for dynamic routes.

**Risk Assessment: HIGH.** Without a proven build transition, the central old-shape acceptance test does not exercise the intended upgrade.

## 16-14

**Summary:** Provisioning is appropriately delayed until approval and export. The durable approval record and existing-database adoption rules are incomplete.

**Strengths**
- Keeping exact config assertions after provisioning preserves the current configuration guard (`app/tests/hosting-repo.test.js:25–45`).
- The export-first step uses an existing local, transactional export rather than introducing another transfer path (`app/src/store/repository.js:434–445`).

**Concerns**
- **MEDIUM — The export answer is consumed but never explicitly persisted.** Task 2 receives it, but Task 3’s required Provisioning fields omit the answer, row ID and time (`P/16-14-PLAN.md:118,130`). The later deploy explicitly requires that answer in `16-RECORD.md`.
- **MEDIUM — Finding a database named `sprinkles` is insufficient to adopt it.** Task 3 adopts an existing matching name without checking its schema, migration history or contents (`:130`). That is weaker than the fresh-from-seed requirement.
- **LOW — The Export expectation is wrong.** The row expects a file named for today (`:90`), but the actual download is `sprinkles-store.json` (`app/src/ui/Shell.jsx:430`).

**Suggestions**
- Persist the export confirmation and approval provenance before provisioning completes.
- Inspect an existing database and distinguish a known retry from an unrelated or populated database.
- Correct the device instructions to the actual filename.

**Risk Assessment: MEDIUM.** The sequence is careful, but resumption and retry behavior need explicit evidence.

## 16-15

**Summary:** The aggregate gate and device handoff are useful. Several claimed proofs are weaker than their labels, and one measurement has no assigned procedure.

**Strengths**
- The previous phase’s checker provides genuine fail-fast execution and requires positive completion markers (`15-check.sh:42–68`).
- The existing outside classifier correctly distinguishes an Access redirect from an arbitrary 403 (`app/scripts/deploy-checks.mjs:60–93`).

**Concerns**
- **HIGH — The inside check proves a valid authentication path, not refusal of an unverifiable sign-in.** Opening `/api/state` without the version header should reach `dataversion` only after authentication (`P/16-15-PLAN.md:92`; `P/16-07-PLAN.md:104`). That is useful positive evidence, but it does not satisfy the stated inside-login negative-authentication proof.
- **MEDIUM — A1 has no measurement row or equivalent procedure.** The rows at `P/16-15-PLAN.md:92` cover A3 and A5, while the readbacks at `:135` select only data version and maker count. Neither measures first-seed versus repeated-request rows written.
- **MEDIUM — Median CPU is insufficient for the stated concern.** A median below 10 ms can hide cold JWT verification, first-seed requests or individual limit failures (`:92`).
- **MEDIUM — The regression aggregate omits relevant existing checks.** The previous aggregate includes `--pens`, Update-offer and policy conformance (`15-check.sh:89–101`); the new list omits them while changing boot, Shell and ReadingLayout (`P/16-15-PLAN.md:88`).

**Suggestions**
- Label production positive-auth evidence accurately and agree how the inside-negative criterion will be demonstrated or explicitly scoped.
- Assign A1 an actual measurement procedure.
- Measure cold and warm API paths and inspect limit errors, not only median CPU.
- Retain the affected existing regression checks and keep hosted UAT pending until answered.

**Risk Assessment: HIGH.** `PHASE16 PASS` otherwise risks being read as stronger evidence than the aggregate supplies.

## 16-16

**Summary:** This is a small, well-bounded library change. The principal weakness is its proof that the existing dated layout remains unchanged.

**Strengths**
- Removing the unconditional empty date paragraph fixes a concrete implementation issue (`app/src/ui/library/ReadingLayout.jsx:14–22`) and directly follows decision 44 (`.planning/sketches/018-control-library/CONTRACT.md:85–87`).
- Keeping the second phrase in the accessible name preserves information when visual space narrows; the existing status item already renders caller words inside the link (`app/src/ui/library/BarStatusItem.jsx:26–40`).

**Concerns**
- **LOW — An unchanged caller file does not prove unchanged rendering.** The acceptance criterion checks that `PrivacyPage.jsx` has no diff (`P/16-16-PLAN.md:104`), but the shared layout and CSS it consumes are changing. Its dated invocation is at `app/src/ui/PrivacyPage.jsx:100–108`.
- **LOW — The new second-phrase state is not explicitly added to `/components`.** Task 2 changes the library API without naming a specimen update (`P/16-16-PLAN.md:124`).

**Suggestions**
- Verify both dated and undated layout geometry.
- Add a second-phrase specimen and inspect its accessible name above and below the breakpoint.

**Risk Assessment: LOW.** The implementation is localized and its remaining gaps are verification details.

## 16-17

**Summary:** The end-state coverage is thoughtful, but expired authentication has no recovery path and the retry test does not necessarily reach the failure it claims to exercise.

**Strengths**
- `StatePanel` already supports caller-controlled focus, optional count markup and actions (`app/src/ui/library/StatePanel.jsx:13–21`), so these states need little new presentation machinery.
- Testing Ready with and without an active worker follows D-10 and the existing service worker’s install-before-offline behavior (`app/sw/sw.js:19–30`).

**Concerns**
- **HIGH — An expired Access session can trap first copy in an endless retry loop.** The client classifies an opaque redirect as `signedOut`, while this panel turns stopped results into Try again (`P/16-09-PLAN.md:107`; `P/16-17-PLAN.md:87`). Retrying the same API call does not authenticate. Reloading an app route may also stay entirely inside the service-worker navigation cache (`app/sw/sw.js:27–30`).
- **MEDIUM — The page-two failure test needs more than the seed fixture.** The test specifies failure on page 2 (`P/16-17-PLAN.md:87`), but `runFirstCopy` requests 200 records per page (`P/16-09-PLAN.md:107`) and the current seed has 39.
- **MEDIUM — Panel Update repeats the direct-`take` problem.** It is specified to call the hook directly (`P/16-17-PLAN.md:113,120`), bypassing Shell’s visible flush-failure handling (`app/src/ui/Shell.jsx:468–470`).

**Suggestions**
- Let Try again initiate top-level Access authentication when the failure is `signedOut`, then resume the original route without replacing local data prematurely.
- Use a genuinely multi-page fixture or an explicit test page-size control.
- Reuse the established Update failure presentation and test retry after a refused flush.

**Risk Assessment: HIGH.** Authentication expiry is a reachable first-copy failure, even though the broader joined-device “Sign in again” feature belongs to Phase 17.

## Cross-plan assessment

**Coverage: 17 of 17 plans reviewed.**

**Overall recommendation: request changes before execution. Overall risk: HIGH.**

The plans are strong on explicit ownership, transactional writes, component reuse and test infrastructure. The main weakness is that several mechanisms are assumed to provide guarantees they do not actually provide.

### Highest-priority corrections

1. **Prove complete-copy integrity before replacement.** Add transport completeness and relational checks; the current validator accepts incomplete and internally inconsistent copies.
2. **Make migration completion unambiguous.** A successful process exit can currently follow declining the migration prompt.
3. **Repair the first-copy navigation boundary.** Privacy must remain reachable, Places must have a valid target, and expired authentication must be recoverable.
4. **Add real committed-write notifications.** Shell’s import revision cannot drive waiting counts after Save.
5. **Preserve Import’s existing guard path.** Tools must call `chooseImportFile`, not directly activate the input.
6. **Make the API/version contract executable.** Resolve the contradictory zero/whitespace tests and define central/build/client version precedence.
7. **Exercise the actual old-build update path.** Swapping servers and reloading does not bypass the installed service worker.

### Additional integration decisions

- **Owner binding:** Carry an opaque maker ID in the first-copy response and device state. This establishes ownership without prematurely building account-switching UI.
- **Seed evolution:** Connect the immutable ledger to runtime seeding and test full-seed revision transitions.
- **Verification quality:** Prefer adversarial behavioral checks over token scans or counts. Merely finding `maker_id` in SQL does not prove filtering; a shape-number pin does not detect an unversioned shape change; a successful validator result does not prove copy completeness.
- **Completion evidence:** Keep local automation, successful deployment and hosted-device acceptance separately evidenced. The phase can be ready for UAT without being fully accepted.

**Question before execution:** What exact evidence must be true before `applyFirstCopy` is allowed to clear the existing records—and do the revised tests prove every part of that condition?


---

## OpenCode Review (opencode-carbon)

## 16-01

### 1. Summary
Plan 16-01 rewrites D16 as settled in `product-requirements/03-decision-register.md`, generates the initial Mark's List rows in `16-device-checks.md` validated by `16-row-check.mjs`, blocks on Mark's approval and two one-way protocol/schema decisions, and then removes the `(provisional)` persistence label from `.planning/PROJECT.md` and `.claude/CLAUDE.md`. While the gating order honors `D-06` and `POLICY-03`, several adjacent handoff files in `product-requirements/` still state that D16 is open, and the `decide-data-version-protocol` option text conflates "behind" and "ahead" devices in a way that propagates a UX bug into later plans.

### 2. Strengths
- **Exact alignment with register revision conventions**: `product-requirements/03-decision-register.md:20, 402-427` (`D14`) uses `Accepted as revised` and `**Supersedes:**`, and Task 3's `grep -c 'Accepted as revised'` check (`[HEAD=4 EXPECT>=5]`) matches the exact 4 existing occurrences at lines `8, 20, 151, 404`.
- **Automated PII/secret guard on Mark's List rows**: Copying `.planning/phases/15-sprinkles-opens-with-no-connection/15-row-check.mjs:98-100` enforces regex checks against email addresses, 32-hex account IDs, step-count caps (`MAX_STEPS = 10`), and phase markers in row IDs before the orchestrator writes anything.
- **Respects `.claude/CLAUDE.md` ownership boundaries**: Explicitly edits `.claude/CLAUDE.md:17` by hand rather than running destructive `generate-claude-md`, and routes `PRODUCT.md:13, 119` to Impeccable (`document`) per `.claude/CLAUDE.md:24`.

### 3. Concerns
- **MEDIUM — Incomplete `product-requirements/` sweep leaves conflicting "D16 is open" statements in default-read files**: `.planning/PROJECT.md:7` and `.claude/CLAUDE.md:9` instruct every reader to read `product-requirements/README.md` first, yet `product-requirements/README.md:22` states `"Storage and synchronization architecture remain open."` Likewise, `product-requirements/01-product-brief.md:77`, `product-requirements/04-requirements.md:5`, and `product-requirements/07-framework-handoffs.md:19` all explicitly state `"Accepted D16 leaves storage and synchronization architecture open"` (unlike `03-decision-register.md:446`, which is inside D16's own section).
- **MEDIUM — `decide-data-version-protocol` option wording misstates STORE-04 for ahead devices and local reads**: Task 1's `own-number` text says `"a device that is behind or ahead is told to update before anything is read or written."` First, local reading and exporting still work (`STORE-04`), so `"before anything is read or written"` without `"from the central store"` is misleading. Second, a device that is *ahead* of the central store (`header > central`, e.g., during a Worker rollback or staged deploy gap) already has the newer app and cannot "update" itself; Task 3's recording rule (`426` `update` for any mismatch, `503` `updating` only when `central_meta` differs from Worker `DATA_VERSION`) causes ahead clients in `16-07`/`16-09`/`16-11` to display `"This device has an older Sprinkles"`.
- **LOW — Stale plan reference in `must_haves`**: `must_haves.truths[6]` states `"plan 16-12 edits the Conventions section of .claude/CLAUDE.md in a later wave"`, whereas plan `16-13` (Wave 8, Task 3) actually performs that edit.
- **LOW — `PRODUCT.md` line citation mismatch within plan**: `must_haves.prohibitions[1]` and Task 3 only cite `PRODUCT.md` line 119, whereas `<output>` accurately notes both `PRODUCT.md:13` (`"open decision (D16)"`) and `PRODUCT.md:119`.

### 4. Suggestions
- Reconcile or append a Phase 16 alignment note to `product-requirements/README.md:22` (and `01-product-brief.md:77`, `04-requirements.md:5`, `07-framework-handoffs.md:19`), or explicitly document in D16's `Alignment` field that D16 supersedes those 2026-09-05 packet summaries.
- Reword `own-number` in `decide-data-version-protocol` to say `"a device that is behind is told to update before it reads from or writes to the central store, while keeping its own copy readable and exportable"`, and record `503` (`updating`)—not `426` (`update`)—when a client sends `header > central`.
- Fix the `16-12` typo to `16-13` in `must_haves.truths[6]` and cite both `PRODUCT.md:13` and `PRODUCT.md:119` in Task 3.

### 5. Risk Assessment
**LOW** — Pure documentation and human-decision gating with no `app/` code touched, though the protocol refusal semantics recorded in `16-RECORD.md` directly shape `16-07` and `16-09`.

---

## 16-02

### 1. Summary
Plan 16-02 gates the installation of `jose@6.2.18` and `@cloudflare/vitest-plugin@1.10.0` behind a blocking human-verify legitimacy check on `npmjs.com`, updates `app/package.json` and `app/package-lock.json` via `--package-lock-only` in the worktree, verifies zero lockfile version drift in a scratch `npm ci --ignore-scripts` install, and adds both packages to the main checkout's `app/node_modules` via a `human-action` checkpoint. The worktree isolation pattern from `13-02-PLAN.md` is well-adapted, with one security gap in Task 3's install command.

### 2. Strengths
- **Preserves worktree isolation and existing pins**: Mirrors `.planning/phases/13-the-component-library/13-02-PLAN.md:82-87` by using `(cd app && npm install --package-lock-only --save-exact ...)` so linked worktrees do not mutate the shared `app/node_modules`, and `app/tests/pwa-config.test.js:48-66` (which pins only the 5 PWA/Workbox packages) remains green.
- **Automated lockfile drift check**: Task 2's inline script verifies every package present in `38c7c158:app/package-lock.json` keeps its exact version before running `npm ci --ignore-scripts` in `$TMPDIR`.

### 3. Concerns
- **MEDIUM — Task 3 runs `npm install --no-save` without `--ignore-scripts` in the main checkout**: Threat `T-16-04` (`high` severity) states install scripts are mitigated by reading `npm view ... scripts` and using `--ignore-scripts`. However, Task 1 only inspects top-level `scripts` on `jose@6.2.18` and `@cloudflare/vitest-plugin@1.10.0` (not transitive dependencies of `@cloudflare/vitest-plugin`), and Task 3's terminal command (`npm install --no-save jose@6.2.18 @cloudflare/vitest-plugin@1.10.0`) omits `--ignore-scripts`. Furthermore, running `npm install --no-save` in the main checkout before Task 2's `package-lock.json` merges resolves transitive sub-dependencies against the live registry rather than Task 2's verified lockfile.
- **LOW — No fallback guidance if `@cloudflare/vitest-plugin@1.10.0` deduplicates an existing transitive package**: Unlike `playwright-core@1.63.0` in `13-02` (which had zero dependencies), `@cloudflare/vitest-plugin@1.10.0` shares transitive dependencies with `vitest@5.0.0` and `wrangler@4.169.0` (`app/package.json:27, 31`). If `npm install --package-lock-only` bumps an unlocked transitive sub-package, Task 2's strict `b.packages[k].version !== v.version` check will fail with no guidance on how to resolve it safely.

### 4. Suggestions
- Add `--ignore-scripts` to Task 3's command: `cd /Users/mark/Documents/projects/sprinkles/app && npm install --no-save --ignore-scripts jose@6.2.18 @cloudflare/vitest-plugin@1.10.0`.
- Also verify in Task 3's `<verification>` script that `@cloudflare/vitest-plugin` imports cleanly from `$M/app` (`await import('@cloudflare/vitest-plugin')`), matching how `13-02-PLAN.md:114` smoke-tested `playwright-core` from the main checkout.

### 5. Risk Assessment
**LOW** — Exact version pins, human verification before any registry download, and scratch `npm ci --ignore-scripts` verification keep supply-chain and lockfile risk minimal once `--ignore-scripts` is added to Task 3.

---

## 16-03

### 1. Summary
Plan 16-03 bumps `DB_VERSION` from 10 to 11 in `app/src/store/db.js` with guarded creates for `syncMeta` and `syncState`, adds `deviceSyncState`, `applyFirstCopy`, and `waitingCount` to `app/src/store/repository.js`, implements pure helpers `draftsKeptAtFirstCopy` and `countWaiting` under `app/src/domain/`, and adds the `db-upgrade-11.test.js` old-shape proof. While the transactional `importAll` abort-and-quiet pattern is faithfully reused, `repository.js` lacks a store-change notification mechanism needed by `16-11` (`waitingCount` live updates), and `draftsKeptAtFirstCopy` misses three edge cases around `create`/`edit` drafts and invalid keys.

### 2. Strengths
- **Preserves all Phase 9 `db.js` ratchets**: `app/src/store/db.js:36-42` keeps `if (oldVersion > 0 && oldVersion < 10)` untouched and puts `.clear()` calls inside `app/src/store/repository.js` rather than `db.js`, keeping `app/src/store/db.test.js:518-541` (`destructiveCallsOutsideResetBlock`) green.
- **Atomic transaction error handling**: Modeling `applyFirstCopy` on `app/src/store/repository.js:387-429` (`importAll`) queues requests synchronously, aborts manually on throw, and quiets trailing request rejections so partial writes and unhandled rejections cannot occur.
- **Deliberate updates to version-pinned tests**: Correctly identifies `app/tests/db-upgrade-10.test.js:118` (`expect(DB_VERSION).toBe(10)`) and `app/src/store/db.test.js:36` (`ALL_STORES`).

### 3. Concerns
- **HIGH — Missing change-notification seam on `repository.js` breaks `16-11`'s live waiting count**: Plan `16-11` (Task 1 & Task 2) expects `DeviceState` to refresh `repository.waitingCount()` when a version or batch is saved ("refreshed when the store revision changes"; "after a version is saved through the repository, it reads 'Update needed · 1 waiting'"), without modifying `repository.js`. However, `storeRevision` in `app/src/ui/Shell.jsx:255, 576` **only** increments inside `handleImportChange` (JSON file import)—never on `saveVersion` (`repository.js:148`), `createVersion` (`:157`), `createRecipeWithVersion` (`:173`), `saveFirstVersionOver` (`:216`), `saveBatch` (`:278`), `saveRecipe` (`:300`), or `applyFirstCopy`! Without a change listener on `createRepository()` in `16-03`, saves on the same route (e.g. `saveBatch` when amending/tasting, `saveRecipe` on Rename, or `repository.saveVersion` in `16-11` Task 2) never update the bar's waiting count.
- **MEDIUM — `draftsKeptAtFirstCopy` edge cases (malformed `edit` drafts, colliding `create` IDs, and missing `versionId` keys)**:
  1. Task 2 says an `edit` draft whose `versionId` is in the copy is kept without running `draftMatchesEdit` (`app/src/domain/draft.js:547`). Unlike `RecipePage` (which deletes misfitting pen drafts on open, `draft.js:305`), `app/src/ui/EditRoute.jsx:19-21, 61` **never deletes** a malformed draft (`"deletes nothing, ever"`), leaving a malformed `edit` draft stranded forever. `draftMatchesEdit(draft)` is completely pure (needs no version/catalog) and should gate `edit` drafts just as `draftMatchesCreate(draft)` gates `create` drafts.
  2. Task 2 says `"A create draft that passes draftMatchesCreate is kept whatever the copy holds"`. If `copyVersionIds.has(draft.versionId)` is true, keeping a `create` draft under an existing version's ID violates `app/src/store/repository.js:468-473, 489` (`WR-01`: no `create` draft may share a stored version's ID).
  3. Task 2 says `"A draft of an unknown kind or not a plain object is removed"`, returning keys in `remove` to pass to `tx.objectStore('drafts').delete(key)`. If a test or corrupted entry has `versionId === undefined`, `objectStore.delete(undefined)` throws `DataError` and aborts the entire `applyFirstCopy` transaction.
- **LOW — Incorrect module named in `must_haves.prohibitions[0]`**: Line 39 states `"No module but repository.js imports idb"`, which is backwards: `app/src/store/db.js:1` is the sole module importing `idb` (`app/src/store/db.test.js:12`), while `repository.js:1` imports `./db.js`.

### 4. Suggestions
- Add a lightweight `subscribe(listener)` (or `onChange(listener)`) method to `createRepository()` in `app/src/store/repository.js` that fires after each committed write to `recipes`, `versions`, `batches`, `syncMeta`, or `syncState` (`putVersionChecked`, `createRecipeWithVersion`, `saveFirstVersionOver`, `putAll`, `saveBatch`, `putAllBatches`, `saveRecipe`, `putAllRecipes`, `importAll`, `applyFirstCopy`), so `16-11` (and Phase 17's `SYNC-04` sync-after-save) can subscribe cleanly.
- In `draftsKeptAtFirstCopy(drafts, copyVersionIds)`: require `!copyVersionIds.has(draft.versionId) && draftMatchesCreate(draft)` for `create`, require `copyVersionIds.has(draft.versionId) && draftMatchesEdit(draft)` for `edit`, and filter `remove` to non-empty string keys (`typeof draft?.versionId === 'string'`).
- Fix `must_haves.prohibitions[0]` to read `"No module under app/src but db.js imports idb; every store access goes through repository.js"`.

### 5. Risk Assessment
**MEDIUM** — Core IndexedDB upgrade and single-transaction replace are solid, but omitting a repository write-subscription seam will force an unplanned cross-layer workaround in `16-11`.

---

## 16-04

### 1. Summary
Plan 16-04 adds `BarList` (library decision 45, `D-09`) and the three-line `tools` icon in `BarButton.jsx`, renders ten still specimens plus one live `BarList` in `ComponentsActions.jsx`, and checks visual conformance against `round-4-bar-list.html` via `13-board-check.mjs`. Verifying against the existing scan and gallery tests reveals four concrete integration bugs that will cause `tabindex-scan.test.js`, `ComponentsPage.test.jsx`, and `13-board-check.mjs` to fail unless addressed in this plan.

### 2. Strengths
- **Matches contract CSS and keyboard model**: `round-4-bar-list.html:1363-1376` and `.planning/sketches/018-control-library/CONTRACT.md:94-101` specify exact `.sc-barlist` / `.sc-baritem` rules using existing tokens, double-class specificity `.sc-baritem.sc-baritem` to defeat `app.css:83` (`button:hover`), and plain Tab/Shift+Tab disclosure navigation that avoids iPadOS 27's native `<select>` Tab-drop bug.
- **Handles WebKit touch blur quirk**: Flagged assumption rightly notes WebKit's `focusout` with `relatedTarget: null` on button tap, closing via `document` `pointerdown` instead.

### 3. Concerns
- **HIGH — `src/ui/tabindex-scan.test.js` will fail because `ui/library/BarList.jsx` renders a raw `<button>`**: Task 1 instructs `BarList.jsx` to render a raw `<button type="button" className="sc-ring sc-baritem" tabIndex={0}>` for action rows, and Task 1's `<acceptance_criteria>` runs `src/ui/tabindex-scan.test.js`. However, `app/src/ui/tabindex-scan.test.js:38-45, 191-194, 507-515` (`rawControlsOutsideShared`) fails **any** `.jsx` file under `app/src` (including `ui/library/*.jsx`) that contains `<button>` unless it is listed in `SHARED_CONTROL_FILES` (just as Phase 15 had to add `'ui/library/BarButton.jsx'` at line 44). `app/src/ui/tabindex-scan.test.js` is missing from `files_modified`.
- **HIGH — `src/ui/ComponentsPage.test.jsx` will fail on `BarList`'s `Search` link and `aria-current="page"` still**: `app/src/ui/ComponentsPage.test.jsx:103-122` runs two strict assertions across all elements on `/components`:
  1. Line 107: `for (const anchor of anchors) expect(anchor.getAttribute('href')).toBe('/components');` — `ComponentsActions.jsx` must pass `to: '/components'` (not `'/search'`) on `BarList`'s `Search` row.
  2. Lines 108-120: Every `[aria-current="page"]` node on `/components` that lacks `data-status` is asserted to have `expect(node.tagName).toBe('SPAN')` and `expect(node.hasAttribute('tabindex')).toBe(false)`! Still #9 (`Search` current) renders `<a class="sc-ring sc-baritem" aria-current="page" tabindex="0">`, which immediately fails `ComponentsPage.test.jsx:118`! Because `16-04` does not run `ComponentsPage.test.jsx` in `<verify>`, `16-04` will pass in isolation and break `16-16` / the full suite.
- **HIGH — `BarList` row API omits per-row `data-state` needed for board cells 6, 7, and 8, and Task 1's tag strings do not match `round-4-bar-list.html`**:
  1. Task 1 defines `rows` as `{ icon, words, to, current, onPress }`. On `round-4-bar-list.html` (`.planning/canvas-generators/p16c.py:200-201`), cells 6, 7, and 8 set `data-state="focus"` on `Search`, `data-state="hover"` on `Import`, and `data-state="pressed"` on `Import`. Unless `BarList` forwards `data-state` (e.g., `'data-state': state` or `...rowRest`) onto the rendered `<Link>` / `<button>`, `13-board-check.mjs` will fail cells 6, 7, and 8.
  2. `13-board-check.mjs:457` requires exact character-for-character equality between `<Still tag="...">` and the board's `.lb-tag` (`p16c.py:197-202`, e.g., `"Hover · fine pointer only, subtle surface"`, `"Open · the pressed look held, words kept"`, `"On the Search page: Search is current (the subtle surface, as Search in the bar today)"`), not Task 1's shorthand descriptions.
- **MEDIUM — Missing `ref` prop forwarding on `BarList` breaks `16-12` focus restoration**: Plan `16-12` (Task 2) requires closing the Import error panel at `724..1099` to move focus back to `Tools`. Task 1 defines `BarList({ icon, label, rows, open, onOpenChange, className, style, ...rest })` without an explicit `ref` prop forwarded to the `Tools` `<BarButton>`, AND inside `BarList` itself, pressing `Import` or `Export` while focused inside `ul.sc-barlist__list` unmounts the list (`onOpenChange(false)`), which drops focus to `document.body` unless `BarList` holds an internal ref to its `<BarButton>` and calls `.focus()` when closing from inside the list.
- **LOW — `13-board-check.mjs` runs WebKit only, not Chromium**: `must_haves.truths[0]` and `<verification>` claim `13-board-check.mjs` holds `BarList` in `"WebKit and Chromium"`, whereas `.planning/phases/13-the-component-library/13-board-check.mjs:98, 329` launches `webkit` only (`16-tools-conform.mjs` in `16-12` checks both engines).

### 4. Suggestions
- Add `app/src/ui/tabindex-scan.test.js` (`'ui/library/BarList.jsx'` in `SHARED_CONTROL_FILES`), `app/src/ui/ComponentsPage.test.jsx` (exempting `node.classList.contains('sc-baritem')` alongside `data-status` at line 113, and passing `to: '/components'` in `ComponentsActions.jsx`), and `app/src/ui/library/button-box-hold.test.js` (adding `.sc-baritem.sc-baritem` box-hold coverage) to `16-04`'s `files_modified` and `<verify>`.
- Accept `ref` in `BarList({ ref, icon, label, rows, open, onOpenChange, ... })`, merge it with an internal `buttonRef` on `<BarButton>`, and forward `state` (`data-state={row.state}`) on each row item (`className` and `style` stripped per row as well).
- Instruct the executor to copy the exact `.lb-tag` strings from `round-4-bar-list.html` (and check whether open `BarList` stills in `ComponentsActions.jsx` need spacing or whether `13-board-check.mjs` `--evidence` clips `position: absolute` `.sc-barlist__list` outside `.cp-stage`).

### 5. Risk Assessment
**MEDIUM** — Straightforward component, but guaranteed to fail `tabindex-scan.test.js`, `ComponentsPage.test.jsx`, and `13-board-check.mjs` cells 6–8 without the fixes above.

---

## 16-05

### 1. Summary
Plan 16-05 upgrades `app/scripts/deploy.mjs` and `app/scripts/deploy-checks.mjs` to stage all non-test files under `app/worker/` (including `migrations/*.sql`), symlink `<stage>/node_modules`, run a dry-run bundle check (`BUNDLE`) before touching Keychain secrets or Cloudflare, gate on provisioned D1/Access config values, run remote D1 migrations (`MIGRATE`) before `wrangler deploy`, check `/api/state` and `/api/copy` from outside the login, and add `app/scripts/cf.mjs` as a read/provision-only Keychain runner. Verifying against the installed `wrangler@4.169.0` source in `app/node_modules/wrangler/wrangler-dist/cli.js` reveals a critical interactive-prompt bug in `MIGRATE` and important hardening points for `cf.mjs`.

### 2. Strengths
- **Dry-run bundle gate (`BUNDLE`) before `SECRETS` and `MIGRATE`**: Running `wrangler deploy --dry-run --outdir <stage>/bundle` with `bundleEnv` (stripping `CLOUDFLARE_*` and `CF_*`) before `MIGRATE` guarantees a broken Worker import (`jose` or relative module) can never leave remote D1 migrated under an un-uploadable Worker (`T-16-33`).
- **Real bundle integration test (`deploy-bundle.test.mjs`)**: Spawning the real `app/node_modules/.bin/wrangler` binary over `realStage` (and proving failure without the `node_modules` symlink and intact `app/node_modules` after `realStage.remove`) directly validates staging mechanics in `vitest`.
- **Fail-closed config gate**: Refusing all-zero UUIDs and all-zero 64-hex `ACCESS_AUD` in `deployConfigProblems` mechanically prevents `main` from deploying an unprovisioned API between Wave 2 (`16-06`) and Wave 9 (`16-14`).

### 3. Concerns
- **HIGH — `MIGRATE` spawns `wrangler d1 migrations apply DB --remote` with `stdio: 'inherit'` and without `--force`, which prompts on a TTY and exits `0` (`MIGRATE PASS`) if declined**: In `app/scripts/deploy.mjs:49-52`, `realSpawn` runs `spawnSync(cmd, args, { stdio: 'inherit', ...opts })`. In `app/node_modules/wrangler/wrangler-dist/cli.js:121400-121403`, when `force` is false and `stdio` inherits an interactive terminal (`!isNonInteractiveOrCI()`), Wrangler pauses for an interactive prompt (`"About to apply N migration(s)... continue?"`)—and if answered `"n"`, `handler` simply `return`s with **exit code `0`**! `deploy.mjs` would then log `MIGRATE PASS` with **zero migrations applied** and upload the Worker against an unmigrated D1 database. Wrangler 4.169.0 provides `--force` (alias `-y`, `cli.js:121348-121353`: `"Automatically apply all pending migrations without prompt"`) specifically to prevent this.
- **MEDIUM — `cf.mjs` running `d1 create sprinkles` without `stdin: 'ignore'` or `--update-config=false` can prompt or patch `app/wrangler.jsonc`**: In `app/node_modules/wrangler/wrangler-dist/cli.js:119853-119879` (`createdResourceConfig`), `wrangler d1 create` prompts `"Would you like Wrangler to add it on your behalf?"` and patches `wrangler.jsonc` unless `isNonInteractiveOrCI()` is true (`fallbackValue: false`) or `--update-config=false` is passed. Because `cf.mjs` claims `"It never writes a file"`, it must pass `stdio: ['ignore', 'pipe', 'pipe']` (and/or `--update-config=false` on `d1 create`).
- **MEDIUM — `cf.mjs` SQL read-only check must block write CTEs and comment/semicolon tricks, and allow `--json` on `d1 list`**: Checking only for `INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|REPLACE` or a second statement misses `ATTACH`, `DETACH`, `VACUUM`, `REINDEX`, `BEGIN`, or `--` comments hiding tokens; conversely, `16-14` Task 3 parses `d1 list` / `d1 info` output, which is far cleaner if `d1 list --json` is allowed in `cf.mjs`.
- **LOW — `deploy.test.mjs` `label()` and `makeRun()` traps**: In `app/scripts/deploy.test.mjs:43`, `args[0] === 'deploy' ? 'deploy' : 'versions'` will mislabel both `deploy --dry-run` (`bundle`) as `'deploy'` and `d1 migrations apply` (`migrate`) as `'versions'`, and `git-show` at line 95 currently returns `"// ${spec}\n"` (invalid JSON for `wrangler.jsonc`).

### 4. Suggestions
- Pass `--remote` **and** `--force` (`['d1', 'migrations', 'apply', 'DB', '--remote', '--force']`) in `deploy.mjs`'s `MIGRATE` step; this also resolves Flagged Assumption `A10` deterministically before production deploy.
- In `cf.mjs`, execute Wrangler via `spawnSync` with `{ cwd: appDir, env, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }`, append `--update-config=false` (or rely on non-interactive fallback with `stdin: 'ignore'`) for `d1 create sprinkles`, allow optional `--json` on `d1 list` and `d1 info DB`, and validate `d1 execute` SQL by stripping none/forbidding comments and semicolons, requiring `/^\s*(SELECT|PRAGMA)\b/i`, and forbidding `/\b(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|REPLACE|ATTACH|DETACH|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK|SAVEPOINT)\b/i`.
- Update `label()` and `makeRun()` in `app/scripts/deploy.test.mjs` so `git-ls-tree` returns `app/worker/index.js\n`, `git-show` for `app/wrangler.jsonc` returns a valid provisioned config JSON, and `label()` distinguishes `bundle`, `migrate`, `deploy`, and `versions`.

### 5. Risk Assessment
**MEDIUM** — Touching the production deploy gate and Keychain runner is security-critical; adding `--force` to `MIGRATE` and `stdin: 'ignore'` to `cf.mjs` eliminates interactive hangs and silent skipped migrations.

---

## 16-06

### 1. Summary
Plan 16-06 converts `app/vitest.config.js` to run two Vitest projects (`app` in node/jsdom and `worker` in `workerd` via `@cloudflare/vitest-plugin`), creates `app/worker/migrations/0001_central.sql`, adds placeholder `d1_databases` and `vars` to `app/wrangler.jsonc` pinned in `app/tests/hosting-repo.test.js`, and defines `DATA_VERSION = 1` in both `src/domain/dataVersion.js` and `worker/dataVersion.js` with parity and shape-pin tests. There is a clear task-ordering bug between Task 1 and Task 2 that will cause Task 1's `<verify>` to crash.

### 2. Strengths
- **Real `workerd` + D1 SQLite execution in `npm test`**: Splits `*.workers.test.js` cleanly into the `worker` project while verifying the `app` project's passed-test count before and after is identical.
- **Mechanical record-shape ratchet**: Pinning `{ DATA_VERSION: 1, STORE_SCHEMA_VERSION: 9, VERSION_SCHEMA_VERSION: 6, BATCH_SCHEMA_VERSION: 4 }` (verified against `app/src/store/transfer.js:63`, `app/src/data/olive-oil.js:14`, and `app/src/domain/batch.js:21`) ensures future record-shape changes cannot forget to bump `DATA_VERSION`.
- **Tight `EXPECTED_CONFIG` update**: Preserves `app/tests/hosting-repo.test.js:38-46, 139-149` exact-key checking rather than loosening `configProblems`.

### 3. Concerns
- **HIGH — Task 1 runs `applyD1Migrations(env.DB, env.TEST_MIGRATIONS)` before Task 2 adds `d1_databases` (`DB`) to `app/wrangler.jsonc`**: In Task 1, `app/wrangler.jsonc:1-10` still has **no** `d1_databases` key (Task 2 adds `d1_databases` and `0001_central.sql`). When Task 1's `<verify>` runs `npx vitest run --project worker`, `worker/test-setup.js` executes `await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)` with `env.DB === undefined`, crashing immediately!
- **MEDIUM — `worker/index.workers.test.js` `GET /` against `exports.default.fetch` will return `404` in a clean worktree with no `./dist` folder**: `app/wrangler.jsonc:9` points `ASSETS` at `./dist`, which is gitignored and absent in a fresh worktree. Calling `exports.default.fetch('https://sprinkl.es/')` hits Miniflare's empty `./dist` binding (`404` on `/` -> fallback `404` on `/`). Task 1 parenthetically hints `"(a fake ASSETS binding if the plugin needs one)"` while also saying `"through the plugin's exports"` (`exports.default.fetch` cannot override `env.ASSETS`).

### 4. Suggestions
- Swap Task 1 and Task 2 (create `worker/migrations/0001_central.sql` and add `d1_databases` + `vars` to `app/wrangler.jsonc` first, then wire `vitest.config.js` and `worker/test-setup.js`), or guard `if (env.DB && env.TEST_MIGRATIONS?.length)` in `worker/test-setup.js` during Task 1.
- In `worker/index.workers.test.js`, explicitly import `worker` from `./index.js` inside the `workerd` runtime and pass `{ ...env, ASSETS: fakeAssets }` for the `GET /` asset test while using `exports.default.fetch` for `/api/x` (which returns `404` in `16-06` and `403` in `16-07`).

### 5. Risk Assessment
**LOW** — Once Task 1/Task 2 ordering and the `ASSETS` test fixture are clarified, all components are well-isolated and verified by `16-RESEARCH.md`'s scratch spike.

---

## 16-07

### 1. Summary
Plan 16-07 implements `worker/auth.js` (`verifyAccess` using `jose`), `worker/api.js` (`handleApi` pipeline and `GET /api/state`), and the `/api` branch in `worker/index.js`, updates `15-offline-walk.mjs`'s `startServer` and `deploy-bundle.test.mjs` to prove `jose` bundles in staged Worker trees, and tests 14 JWT refusal cases plus pipeline status codes. Verification against `jose`, `worker/index.test.js`, and `sw/routes.test.js` highlights two important security/isolation edge cases in `auth.js` and `index.js` and one existing assertion in `worker/index.test.js` that must be updated.

### 2. Strengths
- **Fail-closed request pipeline order**: Returning `403` before `400`/`426`, `426` before `405`, and `405` before `503`/`404` ensures unauthenticated callers learn nothing about routes or data versions, while behind clients attempting a future `POST` receive `426` (`STORE-04`) before `405`.
- **Comprehensive JWT verification**: Requiring `Cf-Access-Jwt-Assertion` header only (never cookies), `algorithms: ['RS256']`, `issuer`, `audience`, `requiredClaims: ['exp', 'iat']`, and a non-empty string `email` lowercased blocks service tokens, `alg: none`, HS256 key confusion, and cross-app Access tokens.
- **No-logging and cache-safety invariants**: Enforces `Cache-Control: no-store`, no `Set-Cookie`, no CORS headers, and zero `console.*` calls in Worker files.

### 3. Concerns
- **HIGH — `verifyAccess` must explicitly reject empty/missing `issuer` and `audience` before calling `jose.jwtVerify`**: In `jose`, passing `audience: undefined` (e.g., if `env.ACCESS_AUD` is missing in a misconfigured environment or a test passes partial `env`) **skips audience verification altogether**, accepting any token from the same Cloudflare Access team! Similarly, `env.ACCESS_TEAM_DOMAIN === undefined` in `worker/index.js` (which happens in existing node tests `app/worker/index.test.js:17-33` and `app/sw/routes.test.js:78-85` where `env = { ASSETS }`) must not throw `Invalid URL` or cache a broken `createRemoteJWKSet('https://undefined/...')` at module scope across tests.
- **MEDIUM — Returning `426` (`error: 'update'`) when `header > options.dataVersion` misdiagnoses an ahead client as "too old"**: Task 1 and Task 3 return `426 { error: 'update', dataVersion: 1 }` for both `0` (behind) and `2` (ahead). In `16-09`/`16-11`/`16-17`, any `426` triggers `"Update needed — This device has an older Sprinkles"`. When `Number(header) > options.dataVersion`, the Worker is older than the client (a rollout/rollback gap), so `503 { error: 'updating' }` is the accurate response (`client.js` already handles `503` as `'updating'`).
- **LOW — Existing `worker/index.test.js:98` test asserts `404` on `/api/x` and `/api`**: Task 3 says `"In index.test.js (node, fake ASSETS) add: GET /api/x without a token answers 403 JSON"`, without noting that `app/worker/index.test.js:98-102` (`it.each(['/cdn-cgi/access/authorized', '/cdn-cgi/x', '/api/x', '/api'])`) currently asserts `expect(r.status).toBe(404)` and must have `/api/x` and `/api` moved out of that `404` assertion. Also update `worker/index.workers.test.js` (from `16-06`) if it asserted a specific status on `/api/x`.
- **LOW — Pipeline order differs from `16-RESEARCH.md` / `16-PATTERNS.md`**: `16-PATTERNS.md:79` (listed in `<context>`) puts `405` before `403`, whereas `16-07` puts `403` -> `400/426` -> `405`. `16-07`'s order is superior and should note that it supersedes `16-PATTERNS.md:79`.

### 4. Suggestions
- In `worker/auth.js`, guard at the top of `verifyAccess`: `if (typeof issuer !== 'string' || !issuer.startsWith('https://') || typeof audience !== 'string' || audience === '' || !keys) return null;`.
- In `worker/index.js`, cache the `createRemoteJWKSet` lazily **keyed by `env.ACCESS_TEAM_DOMAIN`** (and only construct it when `typeof env?.ACCESS_TEAM_DOMAIN === 'string' && env.ACCESS_TEAM_DOMAIN !== ''`, passing `keys: null` otherwise so `verifyAccess` cleanly returns `null` -> `403` in `worker/index.test.js` and `sw/routes.test.js`).
- Return `426` when `Number(header) < options.dataVersion` and `503 { error: 'updating' }` when `Number(header) > options.dataVersion` (matching `16-09`'s `API_CONTRACT`).
- Split `'/api/x'` and `'/api'` out of the `404` `it.each` in `app/worker/index.test.js:98` into the new `403` test.

### 5. Risk Assessment
**MEDIUM** — Core authentication boundary for `SIGN-02` and `SIGN-03`; guarding `issuer`/`audience` non-emptiness and keying the JWKS cache by domain makes it rock-solid.

---

## 16-08

### 1. Summary
Plan 16-08 builds `scripts/build-worker-seed.mjs` and `worker/seed.generated.js` from `src/data/seed-recipes.js`, adds `worker/seed-ledger.json` (`D-02`), implements `ensureSeeded` (`D-01`, `D-02`) and `GET /api/copy` in the Worker, adds source scans for `STORE-03` (no `DELETE`/`DROP`/`TRUNCATE`/`REPLACE`) and `SIGN-03` (`maker_id` in every `records` SQL query), and verifies the Worker against `tests/api-contract.js`. Tracing `ensureSeeded` and `GET /api/copy` reveals a bug in `SEED_RECORDS`'s fields that breaks incremental `SEED_REV = 2` seeding and `seq` numbering in Task 2, plus an edge case on `GET /api/copy` pagination boundaries.

### 2. Strengths
- **Deterministic pre-serialised seed with ledger enforcement**: `app/src/data/seed-recipes.js:87-90` produces 39 deterministic records (8 recipes, 19 Sheet-code-stamped versions, 12 batches); pre-serialising `body` in `seed.generated.js` avoids 255 KB JSON serialisation on Cloudflare's 10 ms free-tier CPU limit, and `seed-ledger.json` mechanically enforces `D-02`'s never-reuse-id rule.
- **Shared contract verification (`contract.workers.test.js`)**: Holding both `tests/fake-central.js` (`16-09`) and the real `workerd` `handleApi` (`16-08`) to one `API_CONTRACT` prevents fake/server drift.
- **Planted-breach SQL scans**: Scanning stripped Worker source and migrations for destructive SQL verbs and `records` queries missing `maker_id` enforces `STORE-03` and `SIGN-03` structurally.

### 3. Concerns
- **HIGH — Task 1 omits `addedIn` from `SEED_RECORDS`, breaking incremental `SEED_REV = 2` seeding and contiguous `seq` numbering in Task 2**:
  - Task 1 specifies `SEED_RECORDS` as `{ tbl, id, body }` (omitting `addedIn`, which `16-RESEARCH.md:369, 379` included!) and writes `ensureSeeded` as queuing one `INSERT ... WHERE m.maker_id = ? AND ? > m.seed_rev` for every record in `records` plus `UPDATE makers SET seed_rev = ?, seq = seq + ?`.
  - Now trace Task 2's test: `"a seed run with rev 2 and one new record adds exactly that record to a maker already at 1, with the next seq, and touches no other row"`. If a maker is at `seed_rev = 1, seq = 39` and `records` has 39 rev-1 records + 1 rev-2 record (index 39, place 40) without `addedIn` filtering:
    1. `ensureSeeded` executes 39 unnecessary conflict no-op `INSERT`s for the rev-1 records,
    2. The 40th record gets `seq = m.seq + 40 = 79` instead of `"the next seq"` (`40`)!, and
    3. `makers.seq` jumps by `40` to `79`!
  - Including `addedIn` on every entry in `SEED_RECORDS` (derived from `seed-ledger.json`!), filtering `const fresh = records.filter((r) => r.addedIn > currentSeedRev && r.addedIn <= rev)`, binding `r.addedIn > m.seed_rev` in each `INSERT`, and advancing `seq = seq + fresh.length` fixes all three issues—except note one subtle race: if two concurrent requests *both* observe `currentSeedRev = 0` when migrating from `0 -> 2`, both filter `fresh` to the same 40 records, the winner inserts `seq` 1..40 and updates `seed_rev = 2, seq = 40`, and the loser's `WHERE ? > m.seed_rev` (`1 > 2` and `2 > 2`) and `WHERE seed_rev < 2` both match 0 rows! So filtering by `currentSeedRev` AND binding `r.addedIn > m.seed_rev` is 100% race-safe!
- **MEDIUM — `GET /api/copy` exact-multiple page boundary and empty-page `cursor` value**: If `total` is an exact multiple of `limit` (or `total === 0` / `after >= maxSeq`), querying `LIMIT limit` and setting `next = rows.length === limit` forces an extra empty page where `rows` is `[]`. If `cursor` on an empty page defaults to `0` or `null` instead of `after`, `runFirstCopy` (`16-09`: `cursor: the last seq`) will overwrite `syncState.cursor` with `0`! Querying `LIMIT (limit + 1)` (slicing to `limit`, setting `next = rows.length > limit`, and `cursor = pageRows.length > 0 ? pageRows.at(-1).seq : after`) avoids wasted empty pages and keeps `cursor` monotonic in all cases.
- **LOW — `after` parameter validation for `after=0`**: Task 3 says `"limit 0 or negative or non-integer and after negative or non-integer are 400 error paging"`. Ensure the regex for `after` allows `'0'` (`/^(0|[1-9][0-9]*)$/` with `Number.isSafeInteger`), unlike `limit` and `X-Sprinkles-Data-Version` which start at `1` (`/^[1-9][0-9]*$/`).

### 4. Suggestions
- Include `addedIn` on each record in `worker/seed.generated.js` (`{ tbl, id, addedIn, body }`, cross-checked against `worker/seed-ledger.json` by `build-worker-seed.mjs` and `seed-source.test.js`), filter `fresh` by `r.addedIn > currentSeedRev && r.addedIn <= rev`, and bind `r.addedIn > m.seed_rev` in the SQL `WHERE`.
- Implement `GET /api/copy` pagination with `LIMIT (? + 1)` so `next` is exact without an empty trailing page, and define `cursor` as `pageRows.at(-1)?.seq ?? after`.

### 5. Risk Assessment
**MEDIUM** — Central data integrity and multi-tenant isolation live here; adding `addedIn` to `SEED_RECORDS` and `LIMIT + 1` pagination prevents `seq` drift and empty-page cursor bugs.

---

## 16-09

### 1. Summary
Plan 16-09 builds `src/central/client.js` (the sole `fetch` caller under `app/src`), `src/central/firstCopy.js` (`runFirstCopy` paging, validation, atomic `applyFirstCopy`, and bounded service-worker offline-readiness check), `tests/api-contract.js` and `tests/fake-central.js`, and rewrites `app/tests/hosting-repo.test.js` to allow same-origin `/api/` `fetch` calls in `src/central/client.js` only. Tracing `runFirstCopy`'s validation call against `app/src/store/transfer.js` uncovers a major validation gap where `16-RESEARCH.md` misstated what `validateStoreFile` checks.

### 2. Strengths
- **Tightly scoped network gate (`POLICY-02`)**: Rewriting `app/tests/hosting-repo.test.js:49-51` to allow `fetch(` in `src/central/client.js` only, requiring `/api/` string/template literals, keeping `XMLHttpRequest`, `sendBeacon`, `WebSocket`, and `EventSource` banned everywhere, and testing four planted breaches preserves `POLICY-02` mechanically.
- **Framework-free orchestration with chaos testing**: Keeping `firstCopy.js` free of React (mirroring `app/src/offline/newBuild.js`) allows fast deterministic testing of mid-paging network drops, `opaqueredirect`, `426`, `503`, non-JSON SPA fallbacks, and two-tab races over `fake-indexeddb`.

### 3. Concerns
- **HIGH — `validateStoreFile` in `app/src/store/transfer.js:686` does NOT check Sheet code uniqueness, `parentVersionId` resolution, `recipeId` resolution, or `catalogConflicts`**: `16-RESEARCH.md:495` claimed `"validateStoreFile over (copy + device reference tables) — Sheet code and catalog rules included"`, and `16-09` relied on that claim. However, `app/src/store/transfer.js:671-675` explicitly documents that `validateStoreFile` checks per-record shape only, while `importStore` (`transfer.js:835-908`) separately checks:
  1. `version.parentVersionId` resolves within `versions` (`lines 844-851`),
  2. `version.recipeId` resolves within `recipes` (`lines 865-872`),
  3. `sheetCodeProblems([], versions)` has no duplicate Sheet codes (`line 880` — without this, two versions sharing a `sheetCode` in a copy would be written by `applyFirstCopy` and **permanently block every future local `saveVersion` / `createVersion` / `createRecipeWithVersion`** in `repository.js:32, 183`!), and
  4. `catalogConflicts({ scales, problems, versions })` (`lines 903-908`).
- **MEDIUM — `runFirstCopy` needs to deduplicate or reject duplicate `(tbl, id)` records and unknown `tbl` values before assembling arrays**: Each record from `/api/copy` is `{ tbl, id, rev, seq, body }`. If `body` fails `JSON.parse`, if `record.body`'s parsed `.id` disagrees with `record.id`, if `tbl` is not one of `'recipes' | 'versions' | 'batches'`, or if a later page carries an updated version of `(tbl, id)` (possible once Phase 17 writes concurrently with a first copy!), pushing blindly into `recipes`/`versions`/`batches` creates duplicate IDs in `validateStoreFile` and `bases`.
- **MEDIUM — Bounded `serviceWorkerReady` wait when `navigator.serviceWorker` is present but no SW script is registered (e.g. dev/static preview without SW)**: In browsers over `http://127.0.0.1` where `isSecureContext` is `true` and `navigator.serviceWorker` exists, if no service worker is registered (such as static test servers or `vite preview`), `navigator.serviceWorker.ready` **never resolves**! Waiting the full 10-second timeout on every load when `await navigator.serviceWorker.getRegistration()` is `undefined` (and none registers shortly) will stall tests by 10 seconds unless `getRegistration()` is checked or tests inject a short timeout / `serviceWorkers: 'block'`.

### 4. Suggestions
- Extract a pure `validateStoreIntegrity({ recipes, versions, batches, library, machines, styles, scales, problems })` helper in `app/src/store/transfer.js` (shared by both `importStore` and `runFirstCopy`) that runs `validateStoreFile` **plus** `parentVersionId` resolution, `recipeId` resolution, `sheetCodeProblems([], versions)`, and `catalogConflicts({ scales, problems, versions })`.
- In `runFirstCopy`, collect paged records in a `Map` keyed by `${tbl}:${id}` (verifying `tbl` is in `['recipes', 'versions', 'batches']`, `rev` and `seq` are positive safe integers, `JSON.parse(body)` succeeds, and `parsed.id === id`).
- Check `navigator.serviceWorker.getRegistration()` (or allow `serviceWorkerReady` injection in `16-api-fake.mjs` / tests) so contexts with no registered service worker don't stall for 10 full seconds before resolving `{ end: 'ready', offline: false }`.

### 5. Risk Assessment
**MEDIUM** — Sharing the full relational/uniqueness integrity check from `transfer.js` and deduplicating paged records makes `runFirstCopy`'s all-or-nothing guarantee genuinely airtight.

---

## 16-10

### 1. Summary
Plan 16-10 hooks `FirstCopyProvider` into `app/src/main.jsx` and `app/src/ui/Shell.jsx` so unjoined devices render `FirstCopyPanel` (`Working` and `Ready` states) under a reduced bar, creates `app/worker-dev/` (`index.js` + `wrangler.jsonc`) for local JWT-verified API serving, and updates `13-board-check.mjs` and `15-offline-walk.mjs` with `16-api-fake.mjs` (`routeApi`, `joinDevice`). Source verification reveals **four high-severity issues**: an un-updated Playwright Vitest test (`app/tests/components-ring.test.js`) that will time out and break the entire test suite, a dead-end `/privacy` link on `FirstCopyPanel`, a `<StrictMode>` double-effect trap, and missed `newContext` sites in `15-offline-walk.mjs`.

### 2. Strengths
- **Clean local dev-Worker isolation (`T-16-23`)**: Keeping `app/worker-dev/` outside `app/worker/` ensures `stagedWorkerFiles` (`16-05`) can never stage it, while minting real RS256 JWTs against `createLocalJWKSet` exercises the production `handleApi` and `verifyAccess` code paths unchanged.
- **Preserves existing `Shell` unit tests**: Provided `useFirstCopy()` defaults to `{ joined: true }` when no `FirstCopyProvider` wraps `<Shell />`, existing `Shell.test.jsx`, `Shell.update.test.jsx`, and `Shell.flyout.test.jsx` keep working unchanged.

### 3. Concerns
- **HIGH — `app/tests/components-ring.test.js` is NOT updated in `16-10` (or any plan) and will time out and fail `npx vitest run` (`GATE tests`)**: `app/tests/components-ring.test.js:37-73` is part of the `app` Vitest suite (`npx vitest run`). It runs a production `vite build` (`import.meta.env.DEV === false`), serves it via Vite's `preview()` (no Worker, so `/api/copy` returns `200 text/html` -> `failed`), opens `${baseUrl}/components` in fresh Playwright WebKit contexts (`deviceSyncState()` is `null`), and waits 20s per test for `document.querySelector('.cp-page')`! Because `16-10` gates `/components` behind `FirstCopyPanel` and Task 1's `<verify>` only runs `src/ui/*` (skipping `tests/components-ring.test.js`), `16-10` will merge a broken full suite that times out for 160+ seconds in `16-11` through `16-15`!
- **HIGH — Clicking `"Privacy and network policy"` on `FirstCopyPanel` is a dead-end no-op**: Both `getting-your-copy.html` (`p16.py:216, 220`) and `FirstCopyPanel` render `<TextLink to="/privacy">Privacy and network policy</TextLink>` during `Working` and `Stopped` (`Couldn't finish`). Yet `16-10` Task 1 renders `FirstCopyPanel` in place of `<Outlet />` whenever `!joined`—even when `location.pathname === '/privacy'`! Clicking `"Privacy and network policy"` changes the URL to `/privacy` while keeping `FirstCopyPanel` on screen and hiding `PrivacyPage`, violating `POLICY-01` (`TRUST-01`) at the exact moment a maker wants to read the policy before/during first copy.
- **HIGH — Missing polite-region wiring in `Shell.jsx` creates a Wave 6 parallel conflict between `16-11` and `16-17`**: `16-10` defers spoken announcements (`"Getting your copy."`, `"Ready..."`, `"Couldn't finish."`) to `16-17` (Wave 6), which says `"through the shell's polite region"`—yet `16-17` does not include `Shell.jsx` in `files_modified` because `16-11` edits `Shell.jsx` in parallel in Wave 6! Furthermore, `app/src/ui/Shell.jsx:590` (`.shell > p.visually-hidden[role="status"]`) is queried directly by `15-offline-walk.mjs:328` and `Shell.update.test.jsx:116` expecting `'Update ready.'` or `''`, so sharing that single `<p>` clobbers `'Update ready.'` when an update waits!
- **MEDIUM — React 19 `<StrictMode>` (`app/src/main.jsx:63`) double-mount hazard in `FirstCopyPanel`**: Task 1 says `"FirstCopyPanel starts runFirstCopy once per tab after mount (guarded against StrictMode's double effect)"`. If implemented in `FirstCopyPanel` with `startedRef` + an effect cleanup flag (`cancelled = true`), `<StrictMode>`'s simulated unmount cancels effect #1 while `startedRef` blocks effect #2, stranding `FirstCopyPanel` on `"Getting your copy"` forever in production/dev `<StrictMode>`!
- **MEDIUM — `15-offline-walk.mjs` has direct `browser.newContext` calls outside `openControlled`, and `env.DEV_DATA_VERSION` is a string**:
  1. Task 2 `<read_first>` only points at `openControlled` (`lines 300-330`), missing `four` (`15-offline-walk.mjs:360`, the uncontrolled-tab pass, which must call `joinDevice` on `u` *without* reloading `u`) and `walkEngine` (`15-offline-walk.mjs:493`, which creates its own context directly and waits for `.home__name` at line 505!).
  2. In `worker-dev/index.js`, `--var DEV_DATA_VERSION:2` sets `env.DEV_DATA_VERSION` as the **string** `"2"`, not the number `2`; passing it unparsed into `handleApi` breaks strict numeric comparison (`!==`) and `426` JSON number typing.
- **LOW — Plain `npm --prefix app run dev` has no Worker**: `16-RESEARCH.md` Pitfall 4 recommended an `import.meta.env.DEV` gate bypass (or Vite proxy to `wrangler dev`) so `npm --prefix app run dev` doesn't permanently land on `"Couldn't finish"`, which `16-10` omitted.

### 4. Suggestions
- Add `app/tests/components-ring.test.js` to `16-10`'s `files_modified` (use `routeApi` + `joinDevice` in `openComponents(context)`, or seed `syncState` before navigation) and run `tests/components-ring.test.js` in `16-10`'s `<verify>`.
- Allow `location.pathname === '/privacy'` to render `<Outlet />` (`PrivacyPage`) under the reduced bar even while `!joined` (with `PrivacyPage`'s `Home` back link returning to `/` and `FirstCopyPanel`, and keeping `openingAddress` as `'/'` if the tab opened directly at `'/privacy'`).
- Own the first-copy state machine and in-flight promise inside `FirstCopyProvider` (never cancelled by `<StrictMode>` effect cleanup or `/privacy` route changes), default `useFirstCopy()` to `{ joined: true }` when rendered outside `FirstCopyProvider`, and add a second dedicated `<p className="visually-hidden" role="status" aria-live="polite" data-sync-status>` in `Shell.jsx` (after line 592, leaving `.shell > p.visually-hidden[role="status"]` first for `'Update ready.'`) fed from context so `16-17` needs zero edits to `Shell.jsx`!
- In `worker-dev/index.js`, convert `env.DEV_DATA_VERSION !== undefined ? Number(env.DEV_DATA_VERSION) : DATA_VERSION`, and in `15-offline-walk.mjs`, join `walkEngine`'s context (`:493`) and `four`'s `u` tab (`:360`, without reloading `u`) in addition to `openControlled` (`:303`).

### 5. Risk Assessment
**HIGH** — Missing `app/tests/components-ring.test.js`, the dead `/privacy` link, the `<StrictMode>` effect trap, and the Wave 6 `Shell.jsx` live-region conflict will cause immediate test timeouts and UI defects unless resolved in `16-10`.

---

## 16-11

### 1. Summary
Plan 16-11 adds `src/central/deviceState.js` (`checkOnOpen`), `src/ui/DeviceState.jsx`, `src/ui/ThisDevicePage.jsx` at `/this-device`, and `BarStatusItem` in `Shell.jsx` showing `"Update needed"` (or `"Update needed · N waiting"`), plus `16-behind-conform.mjs` checking `update-needed.html` in WebKit and Chrome. Source verification uncovered **three high-severity bugs**: `storeRevision` never increments on normal saves, `BarStatusItem` lacks a `!below724` guard so it leaks onto narrow phone viewports, and existing `Shell` tests mock `repository` without `waitingCount`.

### 2. Strengths
- **Matches `R4_Behind` (`update-needed.html`) design & copy**: Both detail strings (with and without `useNewBuild().offered`), `StateBlock` with `mark="attention"`, `ReadingLayout` without `date` (decision 44), arrival focus on the `h1` title, and `aria-current="page"` on `/this-device` match `.planning/canvas-generators/p16.py:147-149, 246-251` word for word.
- **Explicit `STORE-04` Export proof**: Task 2 tests `Export` on a `426`-behind device and asserts both valid `sprinkles-store.json` contents and zero non-`GET` `/api` requests.

### 3. Concerns
- **HIGH — `storeRevision` in `Shell.jsx` NEVER changes on normal saves, so `"Update needed · 1 waiting"` will not update**: Task 1 states `DeviceState` holds `"the waiting count read from repository.waitingCount() (refreshed when the store revision changes)"`, and Task 2 tests `"after a version is saved through the repository, it reads 'Update needed · 1 waiting'"`. In `app/src/ui/Shell.jsx:255, 576`, `setStoreRevision` is called **only** after `importStore` (`handleImportChange`), **never** on `saveVersion`, `createVersion`, `createRecipeWithVersion`, `saveFirstVersionOver`, `saveBatch`, or `saveRecipe`! Without subscribing to a change listener on `repository` (from `16-03`), saving a version, batch, tasting, or recipe rename never updates `waitingCount` in `DeviceState`!
- **HIGH — Missing `!below724` guard on `BarStatusItem` in `Shell.jsx` renders `"Update needed"` below 724px**: Task 1 says `"In Shell.jsx, while behind and joined, render BarStatusItem first in .shell__tools"`. In `app/src/styles/shell.css:1301-1303`, `@media (max-width: 723.98px)` hides **only** `.shell__tools > .shell__place` (`display: none`), NOT `.shell__tools` itself! That is why `app/src/ui/Shell.jsx:293` gates `Update` in JS (`const showUpdate = !below724 && offered;`). Without `!below724` on `BarStatusItem` (and on the `"Update needed."` polite announcement), `BarStatusItem` (`class="sc-ring sc-status"`) renders visibly below 724px, violating `sketch 021` (`p16.py:168`), `D-09`, and `16-12` Task 2 (`"at 723 neither"`).
- **MEDIUM — Existing `Shell*.test.jsx` files mock `repository` as `{}` or `{ listDrafts }` without `waitingCount` or `subscribe`**: `app/src/ui/Shell.test.jsx:15` (`repository: {}`), `Shell.flyout.test.jsx:17` (`{ listDrafts }`), and `Shell.update.test.jsx:14-19` (`{ listDrafts, getDraft, saveDraft, deleteDraft }`) all mock `../store/repository.js`! If `Shell.jsx` mounts `DeviceStateProvider` internally and calls `repository.waitingCount()` unguarded, all three existing `Shell` test suites will crash (`TypeError: repository.waitingCount is not a function`).
- **MEDIUM — Polite live region collision with `'Update ready.'`**: As noted in `16-10`, `Shell.jsx:590` (`.shell > p.visually-hidden[role="status"]`) holds `'Update ready.'` whenever `showUpdate` is true (`R4_Behind`'s primary state!). Writing `'Update needed.'` into that same `<p>` either suppresses `'Update needed.'` or breaks `Shell.update.test.jsx:170` and `15-offline-walk.mjs:382`.

### 4. Suggestions
- Mount `DeviceStateProvider` in `app/src/main.jsx` (add `main.jsx` to `files_modified`, with `useDeviceState()` defaulting to `{ behind: false, waiting: 0 }` when unmounted so isolated `Shell*.test.jsx` tests stay untouched, **and** guard `typeof repository.waitingCount === 'function'`), and subscribe `DeviceStateProvider` to `repository.subscribe(...)` (added in `16-03`) so every store write refreshes `waitingCount()`.
- Gate `BarStatusItem` and the `"Update needed."` announcement in `Shell.jsx` on `!below724 && joined && behind`.
- Announce `"Update needed."` through the separate sync polite live region (`data-sync-status`) rather than `Shell.jsx:590`'s Update-offer region.

### 5. Risk Assessment
**HIGH** — Without `repository.subscribe(...)` and `!below724`, Task 2's save-increments-waiting-count test and `16-12`'s `<724` bar rule will fail.

---

## 16-12

### 1. Summary
Plan 16-12 adds `useBelow1100` (`(max-width: 1099.98px)`) to `app/src/ui/useBelowDesktop.js`, folds `Search`, `Import`, and `Export` in `Shell.jsx` into `BarList` (`Tools`) from `724` to `1099` (`D-09`), wires the closing rules and focus restoration, tests `Export` while behind from the `Tools` list, and checks conformance against `tools-from-724-to-1099.html` at eight widths in `16-tools-conform.mjs`. Checking `app/src/styles/shell.test.js` and `tabindex-scan.test.js` shows that Task 1's instruction to edit `shell.css` is a trap that will trip existing CSS ratchets when `shell.css` actually needs zero changes!

### 2. Strengths
- **Matches `useBelowDesktop.js` SSR/Node-safe media hook pattern**: `app/src/ui/useBelowDesktop.js:41-52` (`useBelow724`) guards `typeof window !== 'undefined' && typeof window.matchMedia === 'function'` and defaults to `false` (desktop >= 1100), so static-markup `Shell.test.jsx` (Node environment) continues rendering `Search`, `Import`, and `Export` unchanged.
- **Thorough interaction & boundary coverage**: Testing cuts at `1100`, `1099`, `984`, `983`, `760`, `724`, and `723`, mutual exclusion with `.shell__import-errors` and the fly-out, and `Export` from inside `Tools` while `426`-behind covers every requirement of `D-09` and `STORE-04`.

### 3. Concerns
- **HIGH — Task 1 instructs adding rules to `app/src/styles/shell.css`, which is unnecessary and will fail `shell.test.js` and `tabindex-scan.test.js`**: Task 1 says `"In shell.css add only what the board's CSS adds for the tools at these widths (the gaps, the list's place under Tools with the panel's z-index), using existing tokens"`. Checking `.planning/canvas-generators/p16c.py:52-77` proves the board added **zero** rules to `shell.css`: `.shell__tools` (`app/src/styles/shell.css:185-189`) already sets `display: flex; align-items: center; gap: var(--gap-m);` across all widths, and `BarList.css` (`16-04`) already owns `.sc-barlist` and `.sc-barlist__list` (`inset-block-start: calc(100% + 2 * var(--gap-xs) + var(--app-rule-row)); inset-inline-end: 0; z-index: var(--app-z-import-errors)`). Worse, `app/src/styles/shell.test.js:95-100, 120-131, 161-162` **forbids** adding a 7th `@media` block or putting any non-`.place` rule inside `@media (max-width: 1099.98px)`, and `app/src/ui/tabindex-scan.test.js:283-288` **forbids** naming any `.sc-*` class in `shell.css`!
- **MEDIUM — Fly-out keyboard trap (`Shell.jsx:361-364`) while `Tools` is present**: In `app/src/ui/Shell.jsx:361-364`, when the `Places` fly-out opens (`724..1589`), `handleKeyDown` traps Tab across `[...headRef.current.querySelectorAll('a[href], button'), ...navRef.current.querySelectorAll('a[href]')]`. Because Task 1 closes `BarList` when the fly-out opens (`if (open) setToolsOpen(false)`), `ul.sc-barlist__list` is unmounted, and `Tools` (`button.sc-barbtn`) becomes the last header button before the fly-out links—which works cleanly **only** if the `useEffect` closing `toolsOpen` runs synchronously or `BarList` renders `open && !openFlyout` during render so no stale open list items remain in `headRef` on the first Tab press.
- **MEDIUM — Focus restoration to `Tools` in `closeImportErrors` (`Shell.jsx:388-392`) requires `toolsRef` on `BarList`**: At `Shell.jsx:391`, `(below724 ? moreSummaryRef : below1100 ? toolsRef : importRef).current?.focus()` only works if `BarList` (`16-04`) forwards `ref={toolsRef}` to its `<BarButton>`.

### 4. Suggestions
- Remove `app/src/styles/shell.css` from `16-12`'s `files_modified` (or state explicitly in Task 1 that `shell.css` already carries `gap: var(--gap-m)` on `.shell__tools` and `BarList.css` carries the list's offset and `z-index`, so `shell.css` needs no rule changes and `shell.test.js` stays untouched).
- Derive effective open state in `Shell.jsx` as `const showToolsList = toolsOpen && below1100 && !below724 && !open && !importErrorsShowing` (in addition to resetting `setToolsOpen(false)` on transitions) so no intermediate render can ever have both overlays mounted.

### 5. Risk Assessment
**MEDIUM** — Removing the erroneous `shell.css` edit instruction and ensuring `BarList` forwards `ref` prevents CSS ratchet test failures and focus-loss bugs.

---

## 16-13

### 1. Summary
Plan 16-13 implements `16-first-copy-walk.mjs` (rung 4 of the test ladder in Playwright WebKit and Chrome against `wrangler dev` + `worker-dev`: empty-device first copy and offline reopen of all routes, `--old-profile` upgrade/replace over a real commit-`38c7c158` profile, `--two-tabs`, and `--second-identity`) and writes `.planning/notes/2026-12-13-update-pattern.md` (`STORE-06`) with pointers in `.planning/codebase/CONVENTIONS.md` and `.claude/CLAUDE.md`. Two mechanics in `--second-identity` and `CONVENTIONS.md` need tightening.

### 2. Strengths
- **True end-to-end old-shape proof in WebKit (`--old-profile`)**: Building `38c7c158` from `git archive` in `$TMPDIR`, authoring a real plan pen draft and a device-only recipe through the old UI, stopping the server, and starting the new build at the **same origin and port** exercises real WebKit IndexedDB `10 -> 11` upgrade + `applyFirstCopy` + `draftsKeptAtFirstCopy` without relying on `fake-indexeddb`.
- **Real server stop for offline verification**: Reuses `15-offline-walk.mjs:175-186` (`accepts(port)` socket poll until connection refused) rather than `context.setOffline(true)`, which `15-offline-walk.mjs:10-11` proved breaks WebKit navigations.

### 3. Concerns
- **MEDIUM — `startServer` wipes `<site>` on every call, which would erase the first maker's D1 rows before `--second-identity` checks them if restarted**: In `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:137-138`, `startServer` runs `rmSync(site, { recursive: true, force: true })`. Task 2's `--second-identity` mode must run both browser contexts (default identity and `extraHTTPHeaders: { 'X-Dev-Identity': 'other@sprinkles.test' }`) against **one** running `startServer` instance, and pass `--config <site>/wrangler.jsonc` when running `wrangler d1 execute DB --local` in `cwd: site` so Wrangler inspects that scratch site's `.wrangler/state` rather than `app/`'s!
- **LOW — Existing LAN UAT bullet in `CONVENTIONS.md:10` and `.claude/CLAUDE.md:47` becomes misleading after Phase 16**: `.planning/codebase/CONVENTIONS.md:10` (and `.claude/CLAUDE.md:47`) currently states `"Device UAT (iPad or iPhone over the LAN) is served from npm --prefix app run build && npm --prefix app run preview -- --host"`. Once `16-10` lands, a fresh device opening `vite preview --host` has no `/api/*` Worker and stops at `"Couldn't finish"` (`wrangler dev` via `worker-dev` is now required for LAN UAT, as `16-15` uses).

### 4. Suggestions
- Specify in Task 2 that `--second-identity` keeps a single `startServer` process up across both browser contexts (passing `extraHTTPHeaders: { 'X-Dev-Identity': 'other@sprinkles.test' }` only on the second context—note `extraHTTPHeaders` is sent on asset requests too, which `worker-dev/index.js` ignores for non-`/api/` paths) and queries `<site>`'s local D1 via `wrangler d1 execute DB --local --json --config <site>/wrangler.jsonc --command "SELECT maker_id, count(*) AS n FROM records GROUP BY maker_id"` in `cwd: site`.
- In Task 3, also update line 10 of `.planning/codebase/CONVENTIONS.md` (and line 47 of `.claude/CLAUDE.md`) to note that LAN device UAT serves the production build through `wrangler dev` (`worker-dev`) rather than `vite preview --host` when `/api/*` is needed.

### 5. Risk Assessment
**LOW** — Pure verification and documentation plan; clarifying single-server D1 inspection in `--second-identity` avoids test-harness pitfalls.

---

## 16-14

### 1. Summary
Plan 16-14 gates remote provisioning on Mark's `D16` approval in `16-RECORD.md`, probes the Keychain token's D1 access via `cf.mjs d1 list`, writes Mark's List rows for reading `ACCESS_AUD`, exporting every device's recipes (`check-export-before-copy`), and optionally widening the token (`todo-token-d1`), and after Mark's answers creates the remote `sprinkles` D1 database and writes the real `database_id` and `ACCESS_AUD` into `app/wrangler.jsonc` and `app/tests/hosting-repo.test.js`. The human safety gates are well-structured, with one gap in what the `d1 list` token probe actually proves.

### 2. Strengths
- **Hard preconditions for `D-06` and export-first**: Refuses to provision or lift the deploy config gate until both `look-d16-settled` is approved in `16-RECORD.md` and `check-export-before-copy` is answered `Done` by Mark.
- **No unannounced remote schema write**: Task 3 creates the empty D1 database and records its UUID in `wrangler.jsonc`, leaving `0001_central.sql` to `16-15`'s announced `deploy.mjs` `MIGRATE` step.
- **Matches `PrivacyPage.jsx` removal instructions**: Naming the D1 database `sprinkles` matches `app/src/ui/ComponentsPieces.jsx:656` / `PrivacyPage.jsx` (`"select the Sprinkles database"`).

### 3. Concerns
- **MEDIUM — `cf.mjs d1 list` only proves `D1:Read`, NOT `D1:Edit`, creating a two-round-trip stall if the token has `D1:Read` only**: Flagged assumption `A2` notes this (`"The probe (d1 list) shows read access only; creation is the first write, so a failed create also routes to the token row"`), **but Task 3 is an `auto` task with no checkpoint after it!** If `d1 list` exits `0` (e.g., token has `Account Read` / `D1 Read` or lacks `D1 Edit` only on `POST /d1/database`), Task 1 skips writing `todo-token-d1`, Mark answers Task 2, and then Task 3 (`cf.mjs d1 create sprinkles`) fails with HTTP `403` Authentication error with no checkpoint task defined to write `todo-token-d1` and resume! (Note: based on `16-RESEARCH.md` `"14-dashboard-readings.md: Workers Admin and Workers Routes Write"`, the token likely has *no* D1 permission at all so `d1 list` will fail with 403 immediately, but Task 3 should explicitly specify returning a dynamic checkpoint for `todo-token-d1` if `d1 create` fails with 403, just as `16-01` Task 3 returns a checkpoint if Mark edits D16.)
- **LOW — Parsing `database_id` from human-formatted Wrangler CLI output**: Without `--json` on `d1 list` (suggested in `16-05`), `d1 create sprinkles` and `d1 list` print formatted boxes/tables; matching the UUID specifically from the `database_id` snippet (`/"database_id":\s*"([0-9a-f-]{36})"/i`) rather than the first UUID in stdout avoids accidentally matching a request/ray ID if Wrangler ever prints one.

### 4. Suggestions
- In Task 3, explicitly specify: if `d1 create sprinkles` fails with an authorization/permission error (when `d1 list` passed), append `todo-token-d1` to `16-device-checks.md` (verified by `16-row-check.mjs`) and return a blocking checkpoint for the orchestrator to post `todo-token-d1` before retrying Task 3.
- Parse `database_id` from `d1 create sprinkles` output via `"database_id": "<uuid>"` (from Wrangler's printed JSON config snippet, verified in `wrangler-dist/cli.js:120024-120028`) and from `d1 list --json` when already present.

### 5. Risk Assessment
**LOW** — Strong human gates (`D-06` and `check-export-before-copy`) and zero data-loss risk before `16-15`'s deploy.

---

## 16-15

### 1. Summary
Plan 16-15 writes `16-check.sh` (running the full Phase 16 verification suite to `PHASE16 PASS`), adds `--serve-lan` and `--serve-lan --ahead` to `16-first-copy-walk.mjs`, walks the end-of-phase device check rows in Playwright WebKit first, announces and runs `npm --prefix app run deploy` from `main`, manages the two sequential LAN iPad checks, and records the deploy and remote D1 state in `16-RECORD.md`. Checking `16-check.sh` against `15-check.sh`, `PRODUCT.md`, and the research assumptions (`A1`, `A3`, `A5`) reveals four concrete gaps.

### 2. Strengths
- **Two-stage LAN check design solves the join-before-behind chicken-and-egg**: Flagged assumption 2 astutely recognizes that an unjoined iPad hitting `--ahead` (`DEV_DATA_VERSION=2`) gets `426` (`Too old` on `FirstCopyPanel`) rather than joining, so sequencing `check-first-copy-lan` (at version 1, exercising `D-10`'s non-HTTPS `Ready` copy!) followed by restarting `--serve-lan --ahead` at the **same IP and port** cleanly exercises both `D-10` and `R4_Behind` on a real iPad!
- **Pre-walking every Mark's List check row in Playwright WebKit**: Recording walked vs. unreachable steps in `16-RECORD.md` catches wording or step-count defects before Mark touches a device.

### 3. Concerns
- **MEDIUM — `16-check.sh` omits `15-board-library.mjs`, `13-board-sheet.mjs`, `15-offline-walk.mjs --pens`, `15-offer-conform.mjs`, and `15-policy-conform.mjs` that `15-check.sh` ran**: Comparing `.planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh:89-105` against `16-15` Task 1 (`lines 75-79`): `16-04` modified `BarButton.jsx` and `ComponentsActions.jsx` (which holds `round-3-amendment` checked by `15-board-library.mjs`!), `16-10`/`16-11`/`16-12` modified `Shell.jsx` (checked by `15-offer-conform.mjs` and `15-offline-walk.mjs --pens`), and `16-16` modified `ReadingLayout.jsx`/`.css` (used by `/privacy`, checked by `15-policy-conform.mjs`!). Note also that `15-offer-conform.mjs` and `15-policy-conform.mjs` open contexts too—if `openControlled` in `15-offline-walk.mjs` calls `joinDevice` (`16-10`), `15-offer-conform.mjs` works automatically, whereas if `15-policy-conform.mjs` opens a fresh context without `openControlled`, check whether it needs `joinDevice` (or `/privacy` unblocked while `!joined`, per `16-10`!).
- **MEDIUM — Task 3 cites a Mark's List row for Assumption `A1`, but Task 1 writes NO row for `A1`**: Flagged assumption 1 and Task 3 (`line 146`) state: `"Add '## Open at UAT' naming A1, A3 and A5 with the row that answers each."` Yet Task 1 (`lines 86-94`) only writes rows for `A3` (`check-api-inside`) and `A5` (`check-worker-cpu`)—there is **no** row in Task 1 that measures `A1` (production D1 `rows_written` on initial seed vs. repeat request)!
- **MEDIUM — `check-api-inside` wording (`"Expect: a short JSON line naming dataversion, not the login page"`) could pass on `403 {"error":"signin"}` if read loosely**: Opening `https://sprinkl.es/api/state` in Safari's address bar sends no `X-Sprinkles-Data-Version` header, so after `verifyAccess` succeeds (`A3`), `handleApi` returns `400 {"error":"dataversion"}`. If `A3` failed (`Cf-Access-Jwt-Assertion` missing), `handleApi` would return `403 {"error":"signin"}`—which is *also* a short JSON line and not the login page! Explicitly writing `Expect: {"error":"dataversion"} (never "signin", and not the login page)` makes `check-api-inside` unambiguous.
- **LOW — `16-check.sh` `PRODUCT.md` grep must not false-trip on `PRODUCT.md:147`**: `PRODUCT.md:147` contains historical council note text `"(TRUST-01 policy, D16-adjacent storage question)"`. The `POLICY-03` sweep in `16-check.sh` should match `open decision \(D16\)|Storage and synchronization architecture \(D16\)` (lines `13` and `119`) rather than a broad `D16.*open|open.*D16`.

### 4. Suggestions
- Include `13-board-sheet.mjs` and `15-board-library.mjs` in `16-check.sh`'s `13-board-check.mjs` step (requiring `>= 6` `PASS coverage` lines), and include `15-offline-walk.mjs --pens` and `15-offer-conform.mjs --selftest` so Phase 15's Update and kept-draft guarantees are regression-tested against the modified `Shell.jsx` and `BarButton.jsx`.
- Either add a step to `check-worker-cpu` (since Mark is already in the Cloudflare dashboard!) reading D1 > `sprinkles` > Metrics > Rows written after reloading twice (`A1`), or measure `A1` via `cf.mjs d1 info DB` / dashboard row and name it explicitly in Task 1.
- Quote `{"error":"dataversion"}` and `"not signin"` explicitly in `check-api-inside`'s `Expect:` line.

### 5. Risk Assessment
**MEDIUM** — First live deploy that replaces device copies (`SYNC-02`); all safety preconditions (`D-06`, `check-export-before-copy`, `BUNDLE`, `MIGRATE`, `OUTSIDE`) are in place once the check script coverage and `A1`/`A3` row details are tightened.

---

## 16-16

### 1. Summary
Plan 16-16 implements library decision 44 (`.sc-read--undated` in `ReadingLayout.jsx` and `ReadingLayout.css` when `date` is omitted, with a specimen in `ComponentsPieces.jsx` checked against `round-4-amendment.html` via `16-board-round4.mjs`) and adds the optional `second` prop to `BarStatusItem.jsx` and `BarStatusItem.css` (visually hidden at `(max-width: 983.98px)` while remaining in the link's accessible name). Verifying against `BarStatusItem.css`, `ComponentsPieces.jsx`, and `round-4-amendment.html` uncovers **two high-severity layout/conformance bugs** that will fail `13-board-check.mjs` in this plan and `16-behind-conform.mjs` / `16-tools-conform.mjs` in Wave 6/7!

### 2. Strengths
- **Preserves `PrivacyPage.jsx` dated layout**: Rendering `<p className="sc-date">{date}</p>` when `date` is truthy/given and adding `.sc-read--undated .sc-h1 + * { margin-top: var(--gap-m); }` only when `date` is omitted leaves `/privacy` (`app/src/ui/PrivacyPage.jsx:108`) and `app/src/ui/library/reading-layout-rules.test.js:1-44` completely unchanged.
- **Surfaces the `"This device, ..."` accessible-name discrepancy transparently**: Flagged assumption 1 accurately notes that `sketch 021` README line 108 prose says `"This device, 3 things to look at, 12 waiting"` whereas every board's HTML (`p16.py:61`, `p16c.py:107`) has no `"This device"` text or `aria-label`, flagging it for Sid rather than inventing unapproved markup.

### 3. Concerns
- **HIGH — Rendering `<span className="sc-status__second">` as a direct child of `.sc-status` (`display: inline-flex; gap: 6px`) breaks box width and spacing above `983.98px`**:
  - Look at `app/src/ui/library/BarStatusItem.css:12-16`: `.sc-status` has `display: inline-flex; align-items: center; gap: var(--gap-xs);` (`6px`).
  - On the boards (`p16.py:61` and `p16c.py:107`), `<a class="sc-ring sc-status"><svg class="sc-mark">...</svg>Update needed · 1 waiting</a>` has **two** flex items (`<svg>` and one text node), with `6px` gap between the icon and text, and normal inline space width (~3.8px) around `·`.
  - Task 2 instructs: `"when given, it renders the caller's children, then a span class sc-status__second holding ' · ' and the second phrase"`. Placed directly inside `<RouterLink className="sc-ring sc-status">`, `{children}` (`"Update needed"`) and `<span className="sc-status__second">` become **two separate flex items**! Per CSS Flexbox §4, flex items are blockified (`display: block`), which **collapses the leading space** of `' · 1 waiting'` AND inserts a **`6px` (`--gap-xs`) flex gap** before `·`! That makes the space before `·` asymmetric (`6px` vs `3.8px` after `·`) and widens `.sc-status` by ~2.2px above `BOX_TOLERANCE = 0.5px`, breaking `16-behind-conform.mjs` (`16-11`) and `16-tools-conform.mjs` (`16-12`) at `1366`, `1100`, `1099`, `1024`, and `984`!
- **HIGH — `13-board-check.mjs` on `round-4-amendment.html` will fail `div.sc-read` `width` by 16px (and `ComponentsPieces.jsx`'s `Still` lacks a `board` prop)**:
  1. Task 1 `<read_first>` says `"app/src/ui/ComponentsPieces.jsx (how a section and its stills carry a board prop)"`, but unlike `ComponentsActions.jsx:20`, `app/src/ui/ComponentsPieces.jsx:23-27` hardcodes `${BOARD}` (`'page-pieces'`) and has **no** `board` prop yet!
  2. On `round-4-amendment.html` (`.planning/canvas-generators/p16.py:289`), Cell #1 (`"Proposed"`) wraps `<div class="sc-read sc-read--undated">` inside `<div style="width:720px" data-measure="lib44a">` (board chrome!). Inside `div.sc-read` (`padding: 48px`, `box-sizing: border-box`), `<section class="sc-state">` has `width: var(--app-col-page)` = `640px`. On `/components`, `library-source.test.js:306-312` forbids adding a `720px` specimen width to `ComponentsPage.css`, so `div.sc-read` in `.cp-stage` measures **`736px`** (`640 + 96`) instead of the board's **`720px`**, failing `13-board-check.mjs:293` (`GEOMETRY_TOLERANCE = 1px`) unless `16-board-round4.mjs` includes a `skips` entry for `.sc-read` `width` (just as `13-board-pieces.mjs:54-61, 105-112` did for `600px` and `520px` board wrappers)!
- **LOW — Inaccurate `[UNVALIDATABLE]` annotation and Chromium claim**: Task 2 says `[UNVALIDATABLE: target BarStatusItem.test.jsx created by task 2]`, whereas `app/src/ui/library/BarStatusItem.test.jsx` (`lines 1-196`) already exists (and note its line 110 test `expect(node.lastChild.nodeType).toBe(Node.TEXT_NODE)` for the no-`second` case: keeping `{second ? <span>{children}<span className="sc-status__second">{` · ${second}`}</span></span> : children}` keeps line 110 passing unchanged!). Also, `13-board-check.mjs` runs WebKit only, not Chromium.

### 4. Suggestions
- In `BarStatusItem.jsx`, when `second` is provided, wrap both phrases in one inline `<span>`:
  `{second ? <span>{children}<span className="sc-status__second">{` · ${second}`}</span></span> : children}`
  That keeps `<StatusMark>` and the outer `<span>` as the only two flex items of `.sc-status` (zero extra `6px` flex gap, zero leading-space collapse, 0.00px box difference against all boards at `>983.98px`, and identical markup when `second` is omitted so `BarStatusItem.test.jsx:110` and `13-board-actions.mjs` pass untouched!).
- Add `board = BOARD` to `Still` in `app/src/ui/ComponentsPieces.jsx:23`, and in `16-board-round4.mjs`, include `skips: [{ cell: 1, element: '.sc-read', check: 'width', reason: 'the board wraps .sc-read in style="width:720px" (board chrome); /components allows only the approved specimen widths (A6)' }]`.
- Also add a rule test in `app/src/ui/library/reading-layout-rules.test.js` pinning `.sc-read--undated .sc-h1 + *` -> `{ 'margin-top': 'var(--gap-m)' }`.

### 5. Risk Assessment
**MEDIUM** — Both layout traps (`inline-flex` `gap` on `.sc-status__second` and `720px` board wrapper on `round-4-amendment.html`) have clean one-line solutions once identified before execution.

---

## 16-17

### 1. Summary
Plan 16-17 completes `FirstCopyPanel.jsx` with the `Stopped` (`Couldn't finish` + `Try again`), `Too old` (`Update needed` with and without `offered`), and `D-10` non-offline `Ready` (`"Your copy is on this device."` without the offline sentence) states, adds arrival/transition title focus and polite announcements, tests two concurrent tabs in `Shell.firstCopy.test.jsx`, and checks side-by-side conformance against `getting-your-copy.html` in `16-copy-conform.mjs`. As traced in `16-10`, this plan directly collides with `16-11` on `Shell.jsx`'s polite region and cements the dead `/privacy` link.

### 2. Strengths
- **Exact implementation of `D-10` (honest offline promise)**: Omitting `"Sprinkles now works without a connection."` when `runFirstCopy` returns `{ end: 'ready', offline: false }` (plain HTTP over LAN or unsupported/blocked SW) while keeping `"Your copy is on this device."` and `Start` avoids promising offline capability the browser cannot deliver, with a negative assertion (`nowhere in the document`) and mutation guard.
- **Covers both `Too old` variants**: Tests `426` both with `useNewBuild().offered === true` (showing `Update` wired to `take`) and `offered === false` (showing the wait sentence and no button, respecting library decision 8: no disabled buttons).

### 3. Concerns
- **HIGH — Wave 6 undeclared dependency / conflict on `Shell.jsx` polite live region**: Task 2 instructs `FirstCopyPanel.jsx` to announce `"Getting your copy."`, `"Ready..."`, and `"Couldn't finish."` `"through the shell's polite region"`, while `files_modified` lists only `FirstCopyPanel.jsx`, `Shell.firstCopy.test.jsx`, and `16-copy-conform.mjs` (because `16-11` is modifying `Shell.jsx` in parallel in Wave 6!). Unless `16-10` (Wave 5) already wired a sync announcement channel in `Shell.jsx` (separate from `Shell.jsx:590`'s `'Update ready.'` `<p>`), `16-17` cannot write to `Shell`'s polite region without editing `Shell.jsx` and conflicting with `16-11`!
- **HIGH — Task 2 explicitly locks in the broken `"Privacy and network policy"` link**: Task 2 `<behavior>` line 95 specifies `"the panel stands in the Outlet's place at /, /notebook and /privacy alike"`. Because `Working` (`copy1`) and `Stopped` (`copy3`) both render `<TextLink to="/privacy">Privacy and network policy</TextLink>`, replacing `<Outlet />` on `/privacy` makes that link do nothing visible when clicked!
- **LOW — `Too old` spoken announcement not specified**: Task 2 specifies spoken lines for `Working` (`"Getting your copy."`), `Ready` (`"Ready. Sprinkles now works without a connection."` / `"Ready."`), and `Stopped` (`"Couldn't finish."`), matching `p16.py:228`, while leaving implicit whether `Too old` says `"Update needed."` or relies on title focus (`h1` `"Update needed"` focused via `titleRef`, which screen readers read on focus). Explicitly stating that `Too old` moves focus to its `"Update needed"` title and makes no separate polite-region announcement (matching `p16.py:228`) avoids ambiguity between `FirstCopyPanel` and `Shell.firstCopy.test.jsx`.

### 4. Suggestions
- Wire the dedicated sync polite live region (`<p className="visually-hidden" role="status" aria-live="polite" data-sync-status>`) in `Shell.jsx` + `FirstCopyProvider` in **Plan `16-10` (Wave 5)** so both `16-11` and `16-17` in Wave 6 can announce through it without conflicting on `Shell.jsx` or clobbering `'Update ready.'`!
- Exempt `/privacy` from being replaced by `FirstCopyPanel` in `Shell.jsx` (`16-10` & `16-17` Task 2 line 95: test `/`, `/notebook`, and `/ingredients` showing the panel, while clicking `"Privacy and network policy"` renders `PrivacyPage` under the reduced bar and `Home` returns to `FirstCopyPanel`).
- State explicitly in Task 2 that `Too old` moves focus to its `"Update needed"` `h1` title and emits no extra polite-region string (per `getting-your-copy.html` Notes, `p16.py:228`).

### 5. Risk Assessment
**MEDIUM** — Visually well-specified against `getting-your-copy.html`, but requires the `16-10` live-region setup and `/privacy` route exemption to avoid Wave 6 conflicts and a broken policy link.

---

# Cross-Plan Synthesis & Overall Assessment

## Critical Blockers to Fix Before Execution (Ranked by Impact)

1. **`app/tests/components-ring.test.js` will break `npx vitest run` (`GATE tests`) starting in Wave 5 (`16-10`)** *(Severity: HIGH — `16-10`)*
   - `app/tests/components-ring.test.js:37-73` builds the production app (`DEV === false`), serves it with Vite's `preview()` (no `/api` Worker), opens `/components` in fresh WebKit contexts (`deviceSyncState()` is `null`), and waits 20s per test for `.cp-page`. None of the 17 plans updates it. Update `openComponents` in `app/tests/components-ring.test.js` in `16-10` to stub `/api/*` + join (or pre-seed `syncState`).

2. **`DeviceState`'s waiting count (`16-11`) relies on `Shell.jsx`'s `storeRevision`, which NEVER increments on saves** *(Severity: HIGH — `16-03`, `16-11`)*
   - `setStoreRevision` (`app/src/ui/Shell.jsx:576`) only runs on JSON file import—never on `saveVersion`, `createVersion`, `createRecipeWithVersion`, `saveFirstVersionOver`, `saveBatch`, or `saveRecipe`. Add a `subscribe(listener)` hook on `createRepository()` in `16-03` (`app/src/store/repository.js`) and subscribe to it in `DeviceState` (`16-11`), while guarding `repository.waitingCount?.()` so existing `Shell*.test.jsx` mocks (`Shell.test.jsx:15`, `Shell.flyout.test.jsx:17`, `Shell.update.test.jsx:14-19`) do not throw.

3. **`deploy.mjs` `MIGRATE` (`16-05`) spawns `wrangler d1 migrations apply DB --remote` with `stdio: 'inherit'` and no `--force`** *(Severity: HIGH — `16-05`, `16-15`)*
   - Verified in `app/node_modules/wrangler/wrangler-dist/cli.js:121400-121403`: without `--force` (`-y`), Wrangler prompts interactively on a TTY and returns exit code `0` (`MIGRATE PASS`!) if declined. Pass `--force` in `deploy.mjs` and `stdio: ['ignore', 'pipe', 'pipe']` + `--update-config=false` in `cf.mjs`.

4. **`FirstCopyPanel`'s `"Privacy and network policy"` link (`to="/privacy"`) is blocked by `FirstCopyPanel` itself** *(Severity: HIGH — `16-10`, `16-17`)*
   - Replacing `<Outlet />` on `/privacy` while `!joined` turns the `"Privacy and network policy"` link on `Getting your copy` and `Couldn't finish` (`p16.py:216, 220`) into a no-op dead link, violating `POLICY-01` (`TRUST-01`). Let `pathname === '/privacy'` render `PrivacyPage` under the reduced bar while `!joined`, and keep `runFirstCopy` state inside `FirstCopyProvider` (which also prevents the React 19 `<StrictMode>` `main.jsx:63` double-mount cancellation bug).

5. **Wave 6 parallel conflict & clobbering on `Shell.jsx`'s polite live region** *(Severity: HIGH — `16-10`, `16-11`, `16-17`)*
   - `16-11` and `16-17` run in parallel in Wave 6; `16-17` cannot edit `Shell.jsx`, and `Shell.jsx:590` (`.shell > p.visually-hidden[role="status"]`) is asserted by `15-offline-walk.mjs:328` and `Shell.update.test.jsx:116` to hold `'Update ready.'`. Add a second dedicated sync polite live region in `Shell.jsx` in `16-10` (Wave 5) so both `16-11` and `16-17` can announce without conflict.

6. **Library & Shell CSS/scan ratchet traps across `16-04`, `16-11`, `16-12`, and `16-16`** *(Severity: HIGH)*
   - **`16-04`**: Must add `'ui/library/BarList.jsx'` to `SHARED_CONTROL_FILES` in `app/src/ui/tabindex-scan.test.js:38-45`, exempt `.sc-baritem` in `app/src/ui/ComponentsPage.test.jsx:113` (and use `to: '/components'`), forward per-row `data-state` for cells 6–8, and forward `ref` to `<BarButton>`.
   - **`16-16`**: Must wrap `{children}` and `<span className="sc-status__second">` inside one outer `<span>` inside `.sc-status` (`app/src/ui/library/BarStatusItem.css:14-16` has `display: inline-flex; gap: 6px`, which otherwise blockifies `.sc-status__second`, strips its leading space, and adds a `6px` gap before `·`!), and add a `width` skip on `.sc-read` in `16-board-round4.mjs` for `round-4-amendment.html`'s `720px` board wrapper (`p16.py:289`).
   - **`16-11`**: Must gate `BarStatusItem` in `Shell.jsx` on `!below724` (`app/src/styles/shell.css:1301` only hides `.shell__tools > .shell__place` below 724px).
   - **`16-12`**: Must **not** add rules to `app/src/styles/shell.css` (`p16c.py` added everything in `BarList.css`, and `app/src/styles/shell.test.js:95-131, 162` and `tabindex-scan.test.js:283` forbid new `@media` blocks, `.shell__*` rules under `1099.98px`, and `.sc-*` selectors in `shell.css`).

7. **Server & client data-integrity / auth guards in `16-06`, `16-07`, `16-08`, and `16-09`** *(Severity: HIGH)*
   - **`16-06`**: Move migration + `wrangler.jsonc` (`DB` binding) before running `applyD1Migrations(env.DB, ...)` in `worker/test-setup.js`.
   - **`16-07`**: Guard non-empty `issuer` and `audience` inside `verifyAccess` (`jose.jwtVerify` skips audience validation when `audience` is `undefined`!), key the lazy JWKS cache by `env.ACCESS_TEAM_DOMAIN`, and return `503 { error: 'updating' }` (not `426`) when `Number(header) > options.dataVersion`.
   - **`16-08`**: Keep `addedIn` on every entry in `SEED_RECORDS` (`worker/seed.generated.js`) so `SEED_REV = 2` inserts only new records with contiguous `seq`.
   - **`16-09`**: Run `parentVersionId` resolution, `recipeId` resolution, `sheetCodeProblems([], versions)`, and `catalogConflicts` from `app/src/store/transfer.js:835-908` in addition to `validateStoreFile` before `applyFirstCopy`.

## Overall Phase Risk Assessment
**MEDIUM-HIGH (reducible to LOW once the 7 items above are amended in the plans)** — The architectural decomposition across 10 waves, the test ladder (pure Node -> fake central -> `workerd` D1 -> Playwright WebKit/Chrome -> LAN/hosted UAT), the single-transaction replace, and the side-by-side sketch conformance discipline are exceptionally thorough. Every blocker found above is a concrete, localized seam mismatch between plans and existing repo ratchets that can be corrected cleanly in the plan text before execution begins.


---

## OpenCode Review (opencode-ergo)

## 16-01

**Summary:** The D16 approval gate is correctly placed first, and the register/row work is well structured. Two governance details need correction: the plan re-asks choices CONTEXT assigns to Claude, and part of the “D16 is open” sweep would leave contradictory prose behind.

**Strengths**
- D-06 is enforced in the right order: register entry and look row before any remote D1 creation, migration, central write, or data-API deploy.
- The register format follows the existing revised-decision precedent in `product-requirements/03-decision-register.md:402-427`.
- Copying Phase 15’s row checker is sound: `15-row-check.mjs:60-100` already checks ids, options, step counts, emails, account ids, and token text.

**Concerns**
- **MEDIUM — Decisions assigned to Claude are turned into blocking decisions for Mark.** `16-CONTEXT.md:87-91` explicitly gives the data-version name/start and table/key names to Claude’s discretion. `16-01-PLAN.md:70,111` instead asks Mark to choose them, including a `table-per-kind` option that the plan admits would require replanning most of the phase. This adds unnecessary approval surface and could reopen a settled implementation choice.
- **MEDIUM — The PROJECT.md sweep leaves a contradiction.** `.planning/PROJECT.md:123` says accepted D16 “keeps storage open and governs.” `16-01-PLAN.md:162` only appends that D16 is now settled rather than rewriting that clause. The later POLICY-03 sweep checks “provisional” labels, so it can pass while this sentence remains wrong.
- **LOW — The register briefly claims “Settled” before approval.** Task 1 writes `D16 — Settled` while the section status is still “Proposed for Mark’s approval.” The register’s own adoption rule at `product-requirements/03-decision-register.md:53-55` says approval precedes the accepted-decision change.

**Suggestions**
- Record `own-number` and `three-tables` as the implementation choices, citing CONTEXT’s discretion clause; reserve Mark’s row for D16’s words unless he asks to reopen those choices.
- Reword `.planning/PROJECT.md:123` directly instead of appending, and extend the POLICY-03 sweep to reject “D16 keeps storage open” and “D16’s open storage decision.”
- Keep the table/status wording proposed until `look-d16-settled` is approved.

**Risk:** **MEDIUM** — the gate is right, but the current wording can create an avoidable stop and leaves contradictory project records.

## 16-02

**Summary:** A careful supply-chain plan: exact pins, human verification before installation, an old-lockfile drift check, and a scratch `npm ci --ignore-scripts`.

**Strengths**
- The pinned versions and peer check match the research’s successful scratch run.
- The lockfile check protects every previously locked version, and the scratch install proves the pair without changing the checkout.
- The human checkpoint is correctly non-auto-approvable.

**Concerns**
- **LOW — Package availability is proven only in the main checkout and a scratch folder.** `app/package.json:13-32` currently has neither package, while plan 16-06 will import `@cloudflare/vitest-plugin` from `app/vitest.config.js`. If a later plan executes in a linked worktree without the same `app/node_modules`, the main-checkout install in Task 3 will not help it. The plan should prove module resolution from the actual execution workspace, not only from `/Users/mark/Documents/projects/sprinkles/app`.

**Suggestions**
- Add a verification step in the Wave 2 workspace: `node -e "import('@cloudflare/vitest-plugin')"` and `import('jose')`, with the expected worktree/node_modules relationship documented.
- Keep the scratch lockfile test; it is the strongest part of this plan.

**Risk:** **LOW** — sound package controls; only the worktree handoff is underspecified.

## 16-03

**Summary:** The database upgrade and replace transaction are designed well, but the draft rule does not fully implement D-04’s stated fit requirement, and one old-shape assertion cannot be literally true.

**Strengths**
- `applyFirstCopy` follows the existing all-or-nothing transaction pattern in `app/src/store/repository.js:387-428`.
- The new stores use guarded creates without touching the bounded reset block at `app/src/store/db.js:36-42,47-77`.
- Keeping `clear()` in the repository rather than `db.js` preserves the existing reset ratchet.

**Concerns**
- **MEDIUM — D-04’s “existing fit test” is deferred, not enforced by the pure rule.** `16-03-PLAN.md:145` keeps every pen/edit draft whose version id exists and explicitly says the fit test runs later. That leaves a draft based on a different central record in IndexedDB after the replace, contrary to the two conditions in `16-CONTEXT.md:31-34`; it disappears only when its page happens to open and delete it.
- **MEDIUM — The export comparison includes a changing timestamp.** `app/src/store/transfer.js:793-806` writes `exportedAt: new Date().toISOString()`. `16-03-PLAN.md:172` requires the export before and after the upgrade to be identical. Two exports at different times will differ unless the clock is fixed or that field is excluded.
- **LOW — The draft tests name one case per kind, but not misfit payloads of each kind.** The create case is covered; a pen or edit draft with the right version id and wrong payload is the case D-04 actually cares about.

**Suggestions**
- Pass the central versions, their batches, and the device catalog into the replacement rule and run `draftMatchesVersion`, `draftMatchesEdit`, and `draftMatchesCreate` there; alternatively, record explicitly that D-04 is satisfied lazily and test that behavior.
- Compare exports with `exportedAt` removed, or use a fixed clock.
- Add misfit-payload tests for plan, record, amend, and edit drafts.

**Risk:** **MEDIUM** — the transaction shape is sound, but the draft contract and one verification need tightening.

## 16-04

**Summary:** The Bar list is correctly treated as a library piece before Shell uses it, but the plan as written will fail the existing raw-control gate.

**Strengths**
- The board is held cell-for-cell, including open, focus, hover, pressed, and current states.
- Closed-list markup, `aria-expanded`/`aria-controls`, focus movement, outside taps, and absence of arrow-key behavior are all specified.
- Decision 45 already exists in `sketch 018`; no design approval is invented here.

**Concerns**
- **HIGH — A new library file containing raw buttons is not added to the raw-control allowlist.** `app/src/ui/tabindex-scan.test.js:38-45` permits raw buttons only in the named shared files, and `app/src/ui/tabindex-scan.test.js:495-514` scans every `.jsx`, including `ui/library/`. `BarList.jsx` will need raw `<button>` elements for Tools and its rows, but `16-04-PLAN.md` neither lists `tabindex-scan.test.js` in `files_modified` nor adds `ui/library/BarList.jsx` to `SHARED_CONTROL_FILES`. The plan’s “scan passes” verification therefore cannot pass as written.
- **LOW — The board check and the source gate need to land in the same task.** Adding the specimen without updating the gate leaves the suite red even though the rendered component is correct.

**Suggestions**
- Add `app/src/ui/tabindex-scan.test.js` to `files_modified`, add `ui/library/BarList.jsx` to `SHARED_CONTROL_FILES` with the same rationale as `BarButton.jsx`, and keep a “check bites” case proving an unlisted raw button still fails.
- Verify `library-source.test.js`, `tabindex-scan.test.js`, and the board spec together in Task 1.

**Risk:** **HIGH** — a known existing test will reject the planned implementation unless the allowlist is changed.

## 16-05

**Summary:** BUNDLE-before-MIGRATE is an excellent safety improvement, and staging the whole Worker is necessary. The existing fake deploy harness and interactive migration behavior need more explicit handling.

**Strengths**
- A real `wrangler deploy --dry-run` before secrets, remote migration, or upload directly addresses the “unresolvable Worker import after migration” failure mode.
- Staging every non-test Worker file from the gated commit, including migrations, is the right replacement for the two-file stage at `app/scripts/deploy.mjs:211-224`.
- The config gate prevents an accidental placeholder-database deploy.

**Concerns**
- **MEDIUM — The existing fake harness cannot distinguish the new wrangler calls.** `app/scripts/deploy.test.mjs:43` classifies every wrangler command as either `deploy` or `versions`; `deploy --dry-run` becomes `deploy`, and `d1 migrations apply` becomes `versions`. The `atDeploy` hook at `app/scripts/deploy.test.mjs:116-122` would also fire for the dry run. In addition, the fake `git show` returns `// <spec>` (`:92-96`), which the new JSON config gate cannot parse. These fixtures must be redesigned, not just have their expected call lists extended.
- **MEDIUM — The first remote migration may wait for a terminal prompt.** `realSpawn` uses `stdio: 'inherit'` at `app/scripts/deploy.mjs:49-51`. Wrangler 4.169.0’s `d1 migrations apply` prompts unless non-interactive; it also provides `-y, --force`. `16-05-PLAN.md:85` leaves this to be discovered on the first real deploy.
- **LOW — BUNDLE output is included in the stage digest.** That is safe, but the test should assert that `bundle/` and `.wrangler/` are treated deliberately rather than accidentally.

**Suggestions**
- Give the fake harness distinct labels for bundle, migrate, and deploy, and make fake `git show` return a valid provisioned `wrangler.jsonc` for that path.
- Invoke migration with `--force` (or `--yes` if renamed in the pinned version) and retain the non-interactive failure test.
- Keep the real dry-run test; it is the strongest protection in the phase.

**Risk:** **MEDIUM** — the architecture is strong, but the deploy tests and prompt handling are likely to cause avoidable red runs.

## 16-06

**Summary:** The Worker test project and schema are appropriately isolated and match the research, with one potentially misleading version-pin message.

**Strengths**
- Running real D1 semantics in workerd, while keeping pure modules in Node, matches the test ladder.
- The migration is forward-only and the config’s `vars` contain non-secret values.
- The parity test between device and Worker `DATA_VERSION` is the right guard.

**Concerns**
- **MEDIUM — The shape pin conflates the export-file version with record shape.** `app/src/store/transfer.js:52-63` defines `STORE_SCHEMA_VERSION` as its own bookkeeping number, separate from record schemas. `16-06-PLAN.md:148` makes any change to it fail a test whose message says “a record shape changed and DATA_VERSION must be raised.” That invites an unnecessary update refusal when only the export layout changes. A developer can edit the pin, but the required message points them the wrong way.
- **LOW — The project split needs to preserve all existing discovery behavior.** `app/vitest.config.js:1-10` is currently a single flat config. The plan correctly checks the test count, but it should also verify that per-file jsdom docblocks and `.test.mjs` files under `app/scripts/` remain in the app project.

**Suggestions**
- Separate the tripwires: record-shape constants prompt a `DATA_VERSION` review; `STORE_SCHEMA_VERSION` prompts an export-compatibility review and does not imply a data-version bump.
- Assert the app project’s discovered file list, not just its passing-test count.

**Risk:** **MEDIUM** — sound foundation, but the version-pin wording can cause a future protocol mistake.

## 16-07

**Summary:** The authentication and refusal pipeline is well designed, but two concrete cases conflict with the existing Worker test and the following seed plan.

**Strengths**
- Verifying the Access assertion itself, with RS256, issuer, audience, required claims, and email, is the correct trust boundary.
- The 403 → 400 → 426 → 405 → 503 ordering fails closed and protects future writes.
- Every SQL owner is derived from the verified token rather than a request header.

**Concerns**
- **HIGH — A prefix match on `/api` would break `/apis`.** `app/worker/index.test.js:97-105` explicitly requires `/apis` to remain an app route and `/api`/`/api/x` not to be app pages. `16-07-PLAN.md:104` says “every path starting /api/”, while its acceptance check looks for `startsWith('/api`; an implementation using `pathname.startsWith('/api')` would return 403 for `/apis` and break the existing test.
- **HIGH — The `/api/state` test expects a pre-seed state that plan 16-08 removes.** `16-07-PLAN.md:106` expects `seq 0, total 0` after the first verified request. `16-08-PLAN.md:115` then runs `ensureSeeded` before every route, including `/api/state`, so the same request will finish with 39 records and `seq 39`. The later plan does not list the earlier test file for amendment.
- **MEDIUM — A 404 for an unknown but verified GET still seeds a maker.** Because seeding precedes routing, any authenticated unknown API path creates a central copy. This is consistent with “first verified request,” but should be an explicit decision rather than a side effect.

**Suggestions**
- Route only when `pathname === '/api' || pathname.startsWith('/api/')`, and keep the `/apis` regression test unchanged.
- Amend `api.workers.test.js` in plan 16-08 to expect `seq 39, total 39`, or define `/api/state` to report pre-seed values and test that contract deliberately.
- State whether unknown verified GETs may create makers; otherwise move seeding into the known routes.

**Risk:** **HIGH** — one likely routing regression and one guaranteed cross-plan test failure.

## 16-08

**Summary:** The guarded per-maker seed is the right design for STORE-02 and SIGN-03, but its tests must absorb the state change it causes, and the ledger does not fully protect the meaning of a shipped id.

**Strengths**
- The `INSERT … SELECT … ON CONFLICT DO NOTHING` guard, per-maker `seed_rev`, and no-device-seed-push rule are well matched to D-01/D-02.
- Two-maker isolation is tested at the same key shape the database uses.
- The source-scan for deletes and the Worker-to-contract test are strong mechanical guards.

**Concerns**
- **HIGH — The 16-07 state expectation is not carried forward.** `16-08-PLAN.md:115` seeds on the first verified request, so `api.workers.test.js` will observe 39 records and `seq 39`, not the `0/0` asserted at `16-07-PLAN.md:106`. `16-08-PLAN.md` does not list that test file in `files_modified`.
- **MEDIUM — The ledger cannot detect a same-table reuse of an id for a different record.** `16-08-PLAN.md:143,148` records only `{ id, tbl, addedIn }`. D-02 forbids an id being “given another meaning” (`16-CONTEXT.md:25-26`). A new record with the same id and table but a different body satisfies every listed ledger check, and `ON CONFLICT DO NOTHING` then prevents it ever reaching a maker.
- **LOW — Two generations in one process do not prove a literal id.** If a seed module called `freshId()` at import, calling the builder twice in one process would repeat the same ids. The regression check needs separate Node processes, as the research spike used.

**Suggestions**
- Amend the state test alongside the seed implementation and make the 39/39 values explicit.
- Add a body fingerprint or original-body hash to the ledger and require an explicit reviewed decision when it changes.
- Run the seed builder in two spawned processes for the fixed-id check.

**Risk:** **HIGH** — the core seed logic is good, but one known test collision and an incomplete id-reuse guard need correction.

## 16-09

**Summary:** The one-file network seam, paged copy, pre-validation, and protocol fake are strong. The remaining gap is that first-copy validation is narrower than import validation.

**Strengths**
- Allowing `fetch` only in `src/central/client.js`, only for same-origin `/api/` literals, is a precise rewrite of the network gate.
- Checking every page’s `dataVersion` before one repository transaction prevents a newer shape being written into an older copy.
- `tests/api-contract.js` gives the fake and the Worker one protocol target, reducing drift.

**Concerns**
- **MEDIUM — `validateStoreFile` does not perform all of import’s integrity checks.** It validates record shape at `app/src/store/transfer.js:686-735`, while `importStore` additionally checks parent/recipe resolution and catalog conflicts at `app/src/store/transfer.js:820-827` and the following pre-check. The central seed is generated from trusted source data in this phase, so the gap is unlikely to bite now, but “one validator set serves import and sync” overstates the protection. A malformed but syntactically valid central copy could replace the device copy and fail later in the UI.
- **LOW — Concurrent tabs of different makers are treated as success.** `applyFirstCopy` returning `applied: false` is treated as Ready regardless of which maker wrote `syncState`. This is unreachable with the current single-email allow list and the deferred second-identity decision, but it should be recorded as a Phase 18 concern.

**Suggestions**
- Factor the cross-record pre-checks into a shared read-only validator, or explicitly scope first-copy validation to the trusted seed and name the deferred integrity work.
- When `applied` is false, read `syncState` and verify it belongs to the same verified maker before reporting Ready.

**Risk:** **MEDIUM** — good network and atomicity design; validation is sufficient for the fixed seed but should not be mistaken for full store integrity.

## 16-10

**Summary:** The dev entry and earlier-tool joins are necessary and well conceived, but a relative-path mistake would stop the dev server serving the app, and provider defaults are needed to keep existing tests valid.

**Strengths**
- Keeping the test-key entry outside `app/worker/` means the deploy stage cannot include it.
- Running the real production `handleApi` with locally signed tokens preserves the verification path.
- Updating the Phase 13 board check and Phase 15 walks to join first is essential and is included.

**Concerns**
- **HIGH — The dev config’s assets path is relative to the wrong directory if copied literally.** `app/wrangler.jsonc:9` has `assets.directory: "./dist"`, which is correct beside `app/wrangler.jsonc`. `16-10-PLAN.md:134` says the dev config uses “the assets block as the production config’s.” In `app/worker-dev/wrangler.jsonc`, `./dist` resolves to `app/worker-dev/dist`, not `app/dist`. The existing scratch-server comment at `15-offline-walk.mjs:133-142` confirms that these paths are resolved relative to the config.
- **MEDIUM — Existing Shell tests render without any new provider.** `app/src/ui/Shell.test.jsx:15,26-39` mounts `Shell` directly and stubs `repository` as `{}`. If `useFirstCopy()` or `useDeviceState()` requires a provider or reads `repository.deviceSyncState()`, these tests will throw or render the first-copy panel. The plan says existing tests pass unchanged but does not define a default context.
- **LOW — First-copy mode does not say what happens to the rail or bottom tabs.** The board defines the bar at 1366; at ≥1590 the rail and below 724 the tabs are separate Shell regions.

**Suggestions**
- Set the dev config’s `assets.directory` to `../dist`, and verify a `200` for `/` and `/api/state` through `wrangler dev --config app/worker-dev/wrangler.jsonc`.
- Give both contexts safe defaults (`joined: true`, `behind: false`) when no provider is present, and test the provider-free Shell suite explicitly.
- State whether the rail/tab row are suppressed or remain navigable during the first copy.

**Risk:** **HIGH** — the dev-entry path can block every WebKit, LAN, and conformance check.

## 16-11

**Summary:** The Update-needed surface is well specified, but the waiting count has no reliable update trigger, and two Shell integration paths are incomplete.

**Strengths**
- The This device words, attention mark, read/Export behavior, and title focus follow the approved board.
- Testing Export from a behind device directly addresses STORE-04.
- The conformance script checks both detail variants and the waiting phrase in two engines.

**Concerns**
- **HIGH — Saving does not change the “store revision” the count is said to follow.** `16-11-PLAN.md:98` refreshes `waitingCount()` when the store revision changes. In `app/src/ui/Shell.jsx:254-255,576`, that revision is incremented only after Import; normal recipe/version/batch saves do not touch it. The required `decide-p16-save-while-update-needed` behavior at `16-11-PLAN.md:32,122` therefore will not update the bar after a Save unless new write notification plumbing is added.
- **MEDIUM — The page’s Update action bypasses the existing failure notice.** `16-11-PLAN.md:98` uses `useNewBuild().take()`. Shell’s bar wraps that call in `pressUpdate`, which announces `UPDATE_REFUSED_STATUS` on `flush-failed` at `app/src/ui/Shell.jsx:465-471`. A This device Update can silently do nothing when a kept draft cannot be written.
- **MEDIUM — The status item is not excluded below 724.** Plan 16-11 renders it whenever behind; the existing phone rule hides only `.shell__tools > .shell__place` at `app/src/styles/shell.css:1297-1303`, not `.sc-status`. This conflicts with D-09’s “below 724 the bar has no tools.”

**Suggestions**
- Add a repository-level change notification for record writes, or a Shell-owned save revision callback used by all save paths; test a real recipe/version save, not only a direct repository write followed by a rerender.
- Factor the bar’s `pressUpdate` into a shared hook/context that includes the notice, and use it on This device.
- Render the status item only at `!below724`, with a 723px regression test.

**Risk:** **HIGH** — the central user-visible requirement, “Save lands and the count rises,” is not wired to an event that currently exists.

## 16-12

**Summary:** The responsive plan is thorough and correctly uses the library Bar list, but focus restoration and the sub-724 boundary need explicit implementation.

**Strengths**
- Width cuts, open-list geometry, tab order, and the Export-from-behind test are all concrete.
- Tools/Import/Export reuse the existing file input and Import path rather than duplicating them.
- The 983 first-phrase rule preserves the full accessible name.

**Concerns**
- **MEDIUM — Import-error focus restoration still targets the old Import button.** `closeImportErrors` focuses `(below724 ? moreSummaryRef : importRef)` at `app/src/ui/Shell.jsx:388-392`. When Import was opened from the Tools list at 724–1099, `importRef.current` is null because that button is not rendered. `16-12-PLAN.md:28,115` requires Close to return focus to Tools, but the plan names no opener-ref change.
- **MEDIUM — The 723 test does not cover the status item.** `16-12-PLAN.md:112` checks that Tools and the three tools are absent at 723, but not the newly added `.sc-status`. Given the CSS hides only `.shell__place` (`app/src/styles/shell.css:1297-1303`), the status item can remain below 724.
- **LOW — The list’s focusout behavior depends on WebKit’s `relatedTarget`.** The plan’s fallback for a null target is reasonable, but the outside-tap and Tab-away cases must be exercised in WebKit, not only jsdom.

**Suggestions**
- Track the actual opener (`importRef` or the Tools button ref) whenever Import is invoked, and use it in `closeImportErrors`.
- Extend the 723 test to assert no status item, no Update, no Tools, and no Search/Import/Export in the bar.
- Keep the WebKit conformance walk for Tab-away and outside-tap closing.

**Risk:** **MEDIUM** — the design is clear, but two existing Shell mechanisms need deliberate adaptation.

## 16-13

**Summary:** This is the right WebKit proof, especially the real version-10 profile, but `--old-profile` as written can leave the old service worker serving the old build and never exercise the new one.

**Strengths**
- A profile created through the previous build’s own controls is much stronger than a synthetic fixture.
- Real server shutdown, two tabs, and a second identity cover the important first-copy cases.
- The update-pattern note and Conventions pointer satisfy the documentary half of STORE-06.

**Concerns**
- **HIGH — Swapping the server and reloading does not activate a waiting build.** The existing update walk has to stop server A, start server B on the same port, trigger the visibility check, wait for Update, press it, and wait for the reload (`15-offline-walk.mjs:369-386`). `16-13-PLAN.md:106` only says to serve the new build and “reload.” The old service worker will continue serving the old app while the new worker waits, so the test can observe DB 10 and the old UI instead of DB 11 and Getting your copy.
- **MEDIUM — The old profile’s kept draft must survive the update flush as well as the first copy.** The Update flow calls `flushAllKeptDrafts` before reload; the test should assert the draft is still present before it asserts the first-copy rule kept it.
- **LOW — `--serve-lan` needs the same process-lifecycle cleanup as the existing walk.** The plan names SIGINT/SIGTERM; the `running` set and port-refusal check in `15-offline-walk.mjs:174-204` should be reused.

**Suggestions**
- Reuse the update walk’s nudge/wait/press sequence, then assert the new build marker before checking DB 11 and the first copy.
- If the intent is to bypass the update mechanism, explicitly unregister the old worker and clear its caches, and label the test as a first-copy test rather than an update test.
- Reuse `startServer`’s stop and port-refusal helpers for the LAN mode.

**Risk:** **HIGH** — without the update step, the phase’s most important old-shape WebKit proof can silently test the old build.

## 16-14

**Summary:** Provisioning is correctly held until D16 approval and export-first, with sensible handling of the AUD tag and token permissions.

**Strengths**
- The remote database is created only after approval, and migrations remain part of the announced deploy.
- The export-first row is a hard checkpoint, not a note.
- The token’s D1 capability is probed before asking Mark to change it, and a failed create also routes to the token row.

**Concerns**
- **MEDIUM — Two human-supplied values remain hard stops with no local substitute.** The AUD tag and, if needed, D1 token permission cannot be derived by the executor. The plan handles them correctly, but schedule risk is concentrated here; a read-only `d1 list` success does not prove `d1 create` will succeed.
- **LOW — The secret checks are stronger for row files than for `16-RECORD.md`.** `16-row-check.mjs` checks the row file; the RECORD’s “no email/account id/token” rule is mostly manual acceptance.

**Suggestions**
- Treat a failed `d1 create` as the expected branch to `todo-token-d1`, with an explicit retry step after Mark edits the token.
- Run a small secret-pattern check over `16-RECORD.md` as well as the row file, while allowing the 64-hex AUD tag.
- Before handing to 16-15, verify `deployConfigProblems` accepts the final config locally.

**Risk:** **MEDIUM** — operationally well gated, but dependent on Mark’s dashboard steps and a token permission that cannot be fully proven by a read probe.

## 16-15

**Summary:** The final check script and UAT rows provide good end-to-end coverage, but the inside-login API check does not exercise the successful API contract.

**Strengths**
- One script runs both test projects, the board checks, conformance scripts, walks, and row checks.
- The deploy is announced, export-first is verified, and outside checks cover both API paths.
- The LAN rows correctly split joining from becoming behind, so D-10 and the 426 path are both exercised.

**Concerns**
- **MEDIUM — A browser navigation to `/api/state` cannot send the required version header.** It will reach the Worker only if Access forwards the assertion, then correctly return `400 {"error":"dataversion"}`. That is useful evidence for A3, but it is not a scripted successful request and does not verify the documented `{ dataVersion, seq, total }` response. The success criterion calls for scripted requests from inside the login.
- **LOW — The row’s “short JSON line naming dataversion” is easy to misread as the successful `dataVersion` field.** The expected status and exact body should be stated, or a separate successful call added.
- **LOW — The two LAN rows depend on a background process surviving between Mark’s answers.** The handoff is described, but the orchestrator should verify the process and port before writing each row.

**Suggestions**
- In the signed-in browser, run a console/page `fetch('/api/state', { headers: { 'X-Sprinkles-Data-Version': '1' } })` and record the 200 body; also record the no-header 400 and, from a signed-out context, the 403/Access behavior.
- Make the row expectations exact: status, error word, and body keys.
- Before writing each LAN row, check the server still answers on the recorded address and port.

**Risk:** **MEDIUM** — the phase gate is comprehensive, but the inside-login proof should exercise both refusal and success explicitly.

## 16-16

**Summary:** A small, well-scoped library plan that correctly builds decisions 44 and the second phrase before their page uses them.

**Strengths**
- The undated Reading layout is held directly to the approved Proposed cell; the comparison cell is excluded.
- The second phrase remains in the accessibility tree while hidden visually, matching option C.
- No page uses either piece prematurely.

**Concerns**
- **LOW — “No date” needs a precise boundary.** `ReadingLayout` currently always renders a date paragraph (`app/src/ui/library/ReadingLayout.jsx:14-22`). Define whether the undated variant applies only to `undefined`/`null` or also to an empty string; the privacy page must remain byte-for-byte unchanged.
- **LOW — `BarStatusItem.test.jsx` already exists.** The plan should extend the existing suite rather than assume a new file, and preserve the existing state/unknown-state tests.

**Suggestions**
- Use an explicit `date == null` rule and test both `date={undefined}` and a normal date.
- Add the second-phrase cases to the existing test file and keep a test that no `second` prop leaves today’s markup unchanged.

**Risk:** **LOW** — narrow, well-understood library changes with no architectural dependency.

## 16-17

**Summary:** The remaining first-copy states and D-10 behavior are well covered, but Update and announcement integration need the same care as the bar’s existing paths.

**Strengths**
- D-10 is tested in the exact environment that exposes the problem: no service worker, with the offline sentence asserted absent.
- Stopped, Too old, two-tab, focus, and spoken-line cases are all named.
- Try again reuses the same all-or-nothing first-copy path rather than adding a recovery write.

**Concerns**
- **MEDIUM — Too old’s Update can fail silently.** `16-17-PLAN.md:121` calls `useNewBuild().take()` directly. Shell’s Update path adds the `UPDATE_REFUSED_STATUS` notice on `flush-failed` (`app/src/ui/Shell.jsx:465-471`). In first-copy mode the Shell’s normal notice/Outlet arrangement is also replaced, so the plan must say where that failure is shown.
- **MEDIUM — First-copy announcements can collide with the existing update live region.** `app/src/ui/Shell.jsx:590-592` owns one region whose exact text is also read by `15-offline-walk.mjs:328,381-389`. A lingering “Ready…” after Start could break “Update ready.” checks or produce double announcements. The plan does not say the region is cleared on Start/unmount.
- **LOW — Two tabs both ending Ready is correct, but only one tab should announce Ready.** The plan does not distinguish the tab that applied the copy from the tab that observed `applied: false`.

**Suggestions**
- Reuse the shared update action with its failure notice, and define where that notice renders while the first-copy panel replaces the Outlet.
- Clear first-copy announcement state on Start and test the region returns to the update-owned text.
- Assert one copy and one successful apply, while allowing both tabs to show Ready.

**Risk:** **MEDIUM** — the state coverage is good, but shared Shell behavior can regress existing Update checks.

## Cross-plan assessment

**Overall risk: HIGH until the concrete integration issues are fixed; MEDIUM afterward.**

The plans are unusually thorough about requirements, security boundaries, and verification. The main risks are not missing scope; they are mismatches with code and test infrastructure that already exists:

1. **Known test-gate failures:** the Bar list’s raw-button allowlist (`16-04`), `/apis` routing (`16-07`), and the `/api/state` expectation after seeding (`16-07`/`16-08`).
2. **Runtime integration gaps:** the dev entry’s assets path (`16-10`), the waiting count’s missing save notification and Update-notice path (`16-11`), and the old service worker in the old-profile walk (`16-13`).
3. **Smaller correctness issues:** draft fit timing (`16-03`), migration/test-harness details (`16-05`), the export-version pin’s message (`16-06`), and the inside-login API check (`16-15`).

None requires changing the phase’s architecture. The guarded seed, per-maker D1 partition, all-or-nothing first copy, data-version gate, library-first UI work, and staged deploy safety are all sound and should be kept.


---

## OpenCode Review (opencode-qwen)

I'll verify the plans against the actual repository before reviewing. Let me start by examining the key referenced files.
# Cross-AI Plan Review — Phase 16: The central store and each device's first copy

**Verification method:** I read the actual repository at HEAD (`04a65e9a`, app tree identical to baseline `38c7c158` — `git diff --stat 38c7c158 HEAD -- app` is empty). Every file:line claim below was checked against source, not taken from the plan text. Key verifications performed: `app/src/store/db.js`, `repository.js`, `transfer.js`, `db.test.js`, `tests/db-upgrade-10.test.js`, `tests/hosting-repo.test.js`, `app/worker/index.js` + test, `app/scripts/deploy.mjs` + `deploy-checks.mjs`, `app/src/domain/draft.js`, `app/src/main.jsx`, `app/src/ui/Shell.jsx`, `shell.css`, `useBelowDesktop.js`, `useNewBuild.js`, the library components, `app/sw/routes.js` + `sw.js`, the seed data (ran it: 8 recipes / 19 versions / 12 batches = 39 records), the decision register, `PROJECT.md`, `.claude/CLAUDE.md`, `PRODUCT.md`, both sketch READMEs and the approval commit `e597739b`, and the Phase 13/15 tooling the plans amend.

**General finding:** these plans are unusually well-grounded. Nearly every quoted line number, constant, and mechanism I checked is accurate. The plans also correctly supersede the stale research on the four points CONTEXT settled after the research was written (create drafts → D-07, Ready-without-offline → D-10, waiting count → D-08, Tools list approval → D-09; the research's Open Question 4 says "not approved" but `.planning/sketches/021-sync-in-the-bar/README.md:5,33,59` and commit `e597739b` record Mark's approval — the plans follow the right authority). The concerns below are real but mostly narrow.

---

## 16-01

**Summary.** Writes D16 as settled in the register, puts three rows to Mark (D16 words, data-version protocol, central schema), records answers, and drops "provisional" after approval. The POLICY-03 sweep is accurate against the actual files, and the gate mechanics (no central write or data-API deploy before approval) are correctly propagated to 16-14/16-15. The main weakness is that two of the three "decide" rows offer options that contradict already-locked decisions or requirements.

**Strengths.**
- Every sweep target verified: register table row at `product-requirements/03-decision-register.md:22`, prose at lines 30, 104, 417, section at 429; `.planning/PROJECT.md:86,123,131,146`; `.claude/CLAUDE.md:17`. The plan even catches `PRODUCT.md:13` (which the research missed — research named only line 119; both verified present).
- The "Accepted as revised ≥ 5 (4 at HEAD)" check is exactly right: `grep -c` returns 4 today.
- Row ids carry no phase marker, matching the actual rule in `15-row-check.mjs:73` (`/(^|-)p\d+(-|$)/` refused).
- Hand-editing `.claude/CLAUDE.md` (never `generate-claude-md`) and routing `PRODUCT.md` to Impeccable respects the repo's ownership rules.
- The register date is read from the row's `resolvedAt`, never typed — good repudiation hygiene.

**Concerns.**
- **MEDIUM — the `file-number` option contradicts STORE-04 and D-03.** STORE-04 requires the data version to change *only* when a record's shape changes; `STORE_SCHEMA_VERSION` (`app/src/store/transfer.js:63`, verified = 9) also rises for file-layout changes, as the option's own cons text admits. D-03 in CONTEXT already locks "its own number." Offering a requirement-violating option as a live choice risks an answer that breaks the requirement it's meant to settle.
- **MEDIUM — the `table-per-kind` option is a phase-invalidating answer.** Plan 16-06's flagged assumption says choosing it means "stop… the phase must be replanned" (every later plan assumes `makers/records/central_meta`). Presenting an option whose selection voids ~10 downstream plans, without a cost warning on the row itself, is a trap for a tired approver.
- **LOW — Task 1 writes the register with Status "Proposed for Mark's approval" while the table row already says "D16 — Settled"** (the verify greps for ≥2 "D16 — Settled" before approval). For the window between Task 1 and Task 3 the register's table and section disagree. Minor, but the register is the product's authority file.

**Suggestions.**
- Reframe rows 2 and 3 as confirmations of the locked shape with the naming details Mark actually owns (header name, first value, table/key names — which CONTEXT lists under Claude's Discretion anyway), or mark `file-number` explicitly as "would violate STORE-04" and `table-per-kind` as "requires replanning the phase."
- Make the table row's status cell read "Proposed" until Task 3, or accept the transient inconsistency in writing.

**Risk Assessment: LOW–MEDIUM.** Mechanically sound and well-gated; the risk is decision-framing, not execution.

---

## 16-02

**Summary.** Pins `jose@6.2.18` and `@cloudflare/vitest-plugin@1.10.0` behind a human legitimacy checkpoint, proves them in a scratch `npm ci --ignore-scripts`, and installs into the main checkout via a human-action step. Careful, proportionate supply-chain handling for two packages whose only SUS signal is recency.

**Strengths.**
- The lockfile-nothing-moved check (diff every entry's version against `38c7c158:app/package-lock.json`) is a strong, cheap drift guard.
- `--package-lock-only` makes the tracked-file change worktree-safe; the acceptance criterion explicitly asserts no `app/node_modules/jose` appears in a worktree, with a named guard mutation.
- Task 3's verification checks both packages exist in the *main* checkout **and** that its tracked package files are unchanged — catches the classic `--no-save` lockfile side effect.
- Peer-range re-check before install (vitest 5.0.0 / wrangler 4.169.0 — both verified in `app/package.json:27,31`) matches the research's scratch-proven combination.
- No install scripts permitted; scratch proof uses `--ignore-scripts`.

**Concerns.**
- **LOW — worktree test execution depends on an unstated environment fact.** Plans 16-06+ run `npx vitest` in the executing checkout; if worktrees have no `node_modules` of their own (the plan's own acceptance criterion contemplates this), they must share the main checkout's. The plan ensures main has the packages but never states how a worktree reaches them. This is presumably established GSD practice, but it's load-bearing for every later plan.
- **LOW — `npm install --no-save` in the main checkout can reconcile the whole tree** against a lockfile that doesn't yet contain the two pins (they're on the plan branch). The tracked-files check catches damage, but a prune of unrelated extraneous packages would not be caught.

**Suggestions.**
- State the worktree `node_modules` arrangement explicitly (symlink to main, or execute-after-merge) in 16-02 or 16-06.
- Prefer `npm ci`-style verification output (added-count) in the summary, as the plan already asks.

**Risk Assessment: LOW.**

---

## 16-03

**Summary.** Database 10→11 with two guarded stores, `applyFirstCopy` (one transaction, replace-never-merge, re-check joined), the pure drafts rule (D-04/D-07) and waiting count (D-08), plus the old-shape proof. This is the phase's most safety-critical client plan and it is largely excellent; one prohibition misstates the seam rule and one downstream consumer (16-11) needs a mechanism this plan doesn't build.

**Strengths.**
- All code claims verified: `DB_VERSION = 10` at `app/src/store/db.js:8`; reset block bounded `oldVersion > 0 && oldVersion < 10` at `db.js:36`; `importAll`'s queue/abort/quiet pattern at `repository.js:387+`; drafts keyed by `versionId` (`db.js:62`); `draftMatchesVersion` refuses `create`/`edit` by name at `draft.js:316`; `VERSION_10_STORES` exists at `db.test.js:438`; the pinned `expect(DB_VERSION).toBe(10)` is at `tests/db-upgrade-10.test.js:118`; the `DB_VERSION + 1` ratchet at `db.test.js:282` will indeed exercise 10→12 after the bump.
- The all-or-nothing test (a version with no id rejects and leaves every store as before) and the two-repository race test (exactly one `applied: true`) are the right proofs; IDB readwrite transactions over overlapping scopes serialize, so the syncState re-check genuinely works.
- Clearing `syncMeta` inside the replace (beyond the research's sketch) is correct for idempotency.
- Edge cases are exhaustive: fresh install, 9→reset→11, interrupted upgrade stays at 10, reopen at 11 no-ops, blocked/step-aside path. The `blocking()` flush at `db.js:111-120` and `main.jsx:43` (`beforeStepAside(flushAllKeptDrafts)`) verified — the concurrency truth holds.
- The deploy-safety output ("NOT safe to deploy on its own… ships with the rest of the phase") is honest about the one-way DB bump.

**Concerns.**
- **LOW — the prohibition "No module but repository.js imports idb" is factually inverted.** Verified: `app/src/store/db.js:1` imports `idb`; `repository.js` does not import it at all. The repo's rule (CONTEXT, `db.js:86-87` comment) is "only `db.js` imports idb." As written, a literal scan enforcing this prohibition would fail on the existing code. Almost certainly a wording slip, but it's in a must-have.
- **MEDIUM (cross-plan) — `waitingCount()` exists but no change-notification surface does.** Plan 16-11 says the count is "refreshed when the store revision changes"; grep of `repository.js` shows no revision, subscribe, or event mechanism. This plan builds the pure count and the read method but not the refresh trigger, and 16-11 doesn't specify one either. The "after a save it reads · 1 waiting" behavior needs a named mechanism (repository event, recount on save/focus/route).
- **LOW — Task 1 deliberately keeps every draft, Task 2 wires the rule.** Fine as a tracer, but if the wave is interrupted between tasks the shipped intermediate state deletes no drafts at replace (safer direction, worth noting).

**Suggestions.**
- Fix the prohibition to "no module but `db.js` imports `idb`."
- Add the refresh mechanism here (e.g., a repository-level change counter or listener registration, additive-only per the seam rule) so 16-11 consumes a defined surface.

**Risk Assessment: LOW–MEDIUM.** The transaction and upgrade design is proven against real code; the gap is the unspecified refresh surface downstream.

---

## 16-04

**Summary.** Builds the Bar list (decision 45) as a library piece with board-held stills and exhaustive open/close/focus behavior, before the bar uses it in 16-12. Correctly treats decision 45 as approved (verified at `.planning/sketches/018-control-library/README.md:107` and commit `e597739b`), overriding the stale research.

**Strengths.**
- Approval authority checked and correct: sketch 018 README records decision 45 approved 2026-12-13; the plan builds what's recorded without editing the README.
- `BarButton`'s `ICONS` map verified (`BarButton.jsx:22`) holds only `update` today — adding `tools` is the right minimal change; unknown icons throw (`BarButton.jsx:30`), so the addition is forced.
- The controlled-component design (never holds open state), the WebKit blur quirk (focusout with null `relatedTarget` never closes; document pointerdown handles outside taps) is a real, flagged platform assumption rather than a guess.
- `--app-z-import-errors` verified at `tokens.css:415` — reusing the Import error panel's z-index is token-clean.
- Guard mutation (`grep BarList Shell.jsx == 0`) enforces "library before bar" ordering; `pieces.test.jsx` already has the className/style-refusal pattern (verified lines 181, 302, 365) to extend.
- Board check runs `--selftest --complete` in both engines, the established Phase 13/15 practice.

**Concerns.**
- **LOW — wave-1 board checks run before the first-copy gate exists (16-10, wave 5), which is fine, but the plan's verify builds with `--outDir` into scratch while `13-board-check.mjs` reads `PROBE_DIST`** — verified the env-var pattern exists in the Phase 15 walk (`15-offline-walk.mjs:76`); the Phase 13 checker's `PROBE_DIST` support is assumed by the plan and used identically in Phase 15 plans, so low risk.
- **LOW — the ten stills plus live specimen assume the board's section/index layout matches `ComponentsActions.jsx`'s Still convention** (plan cites lines 14–30, 343–388; file exists, pattern plausible). If the board's cells don't decompose cleanly, the executor must adapt the spec, not the board.

**Suggestions.**
- Name the fallback if a board cell can't be reproduced as a still (measure-and-record vs. fail), consistent with how 16-12 handles the undrawn bar-without-Update.

**Risk Assessment: LOW.**

---

## 16-05

**Summary.** Teaches the deploy to stage the whole Worker folder with a `node_modules` symlink, prove a real dry-run bundle before any secret read or remote write, apply D1 migrations before upload, gate on provisioned config, and check `/api/*` from outside; adds the allow-listed `cf.mjs`. The safety ordering is the standout design. The significant consequence — main becomes undeployable from wave 1 until wave 9 — is acknowledged but deserves scrutiny.

**Strengths.**
- Verified against `deploy.mjs`: staged list is exactly `wrangler.jsonc` + `worker/index.js` (lines 213–216); flow is STAGE → BUILD → DIST scan → DIGEST (263) → SECRETS (285) → ALTERNATES (299) → RECHECK (338) → DEPLOY (414). Inserting BUNDLE before DIGEST and MIGRATE after RECHECK lands exactly where the plan says.
- The plan correctly anticipates that current `listFiles` (`deploy.mjs:55-63`) would choke on a directory symlink (`readdirSync` dirent for a symlink is neither file nor directory → `readFileSync` on a dir → EISDIR) and specifies skipping symlinks and `.wrangler` in `realStage.list`. This is the kind of traced mechanism the review instructions ask for, and it checks out.
- BUNDLE-before-SECRETS/MIGRATE with a *real* (non-faked) dry-run test, including the negative case (import fails "Could not resolve" without the link), is strong protection against migrating D1 under a Worker that can't deploy.
- `cf.mjs` allow-list (single SELECT/PRAGMA only, no `--local`, no file argument, Keychain masking, shell-token refusal) mirrors `childEnv`/`holdsSecret` verified at `deploy-checks.mjs:237-262`.
- The outside-check honesty (Pitfall 11: it proves Access, not the Worker's refusal) is carried into the failure-line wording.

**Concerns.**
- **MEDIUM-HIGH (operational) — the config gate freezes all deploys for most of the phase.** `deployConfigProblems` requires a provisioned `d1_databases` entry; when 16-05 merges (wave 1) `wrangler.jsonc` has no such key (verified current file), so *every* deploy — including `--placeholder` — fails until 16-14 (wave 9) provisions real values. HOST-02 makes this command the only path to sprinkl.es. A hotfix need during waves 1–8 has no documented escape hatch. The plan's output states this knowingly, but nine waves is a long freeze for a live app Mark uses daily.
- **MEDIUM — MIGRATE unattended behavior (A10) is unproven remotely.** The plan flags it and defers to 16-15's first real deploy; a prompt would hang the deploy mid-run *after* RECHECK. The local evidence ("Using fallback value in non-interactive context: yes") is reassuring but not production proof. At least the failure mode is safe (nothing uploaded).
- **LOW — the bundle resolves packages from the main checkout's `node_modules`, which is not commit-gated.** STAGE's premise is "the gated commit's own files"; a drifted install could bundle code the gated suite never tested. Existing BUILD already has this property, so it's consistent, but worth a `npm ci`-freshness note.
- **LOW — `deployConfigProblems` parses `wrangler.jsonc` with `JSON.parse`;** verified the file is comment-free JSON today, and 16-06 forbids adding comments. The coupling is intentional and tested.

**Suggestions.**
- Consider gating the config check on the staged Worker actually containing the `/api` branch (or a documented, announced override for emergencies), so a screens-only hotfix remains deployable during the phase. If the freeze is accepted, say in the plan how a hotfix would be handled.
- Add a MIGRATE timeout so a hypothetical prompt fails the run instead of hanging it.

**Risk Assessment: MEDIUM.** Technically excellent; the deploy freeze and the unattended-remote-migration assumption are the real risks.

---

## 16-06

**Summary.** Introduces the second Vitest project (workerd + local D1), the first migration, the D1 binding and Access vars with placeholders, and `DATA_VERSION` in both builds with parity and shape-pin tests. The structural choice is named and reviewable as CLAUDE.md requires; the count-before/after guard on the app project is the right migration safety.

**Strengths.**
- Verified: `app/vitest.config.js` is the flat 10-line node config the plan describes; `wrangler.jsonc` is comment-free JSON; `EXPECTED_CONFIG` at `hosting-repo.test.js:25-34` matches exactly, and the "check bites" test `configProblems reports an extra vars key` exists at line 143 — so the deliberate amendment path is real.
- Shape pin values verified against source: `STORE_SCHEMA_VERSION = 9` (`transfer.js:63`), `VERSION_SCHEMA_VERSION = 6` (`data/olive-oil.js:14`), `BATCH_SCHEMA_VERSION = 4` (`domain/batch.js:21`) — research assumption A7 is confirmed, and the plan reads them rather than trusting the research.
- Placeholder `database_id`/`ACCESS_AUD` (all zeros) + the 16-05 gate means this plan cannot accidentally make main deployable — good interlock.
- The `file-number`/`table-per-kind` branches are handled explicitly (stop-and-replan for the latter).
- Migration has no DROP/DELETE (gate), `WITHOUT ROWID` schema matches the scratch-verified research DDL.

**Concerns.**
- **MEDIUM — the first workerd test's ASSETS answer is under-specified.** `index.workers.test.js` expects GET / to answer "from ASSETS (a fake ASSETS binding if the plugin needs one)." At this point `assets.directory: ./dist` may not exist in the executing checkout; the research verified the plugin *loads* without dist, but serving GET / needs real assets or a miniflare override. The executor may burn time here; the plan should name the override (e.g., `miniflare.bindings.ASSETS` stub or a one-file dist fixture).
- **MEDIUM — projects migration blast radius.** ~5,000 existing tests rely on per-file jsdom docblocks under a flat config. The count-before/after guard catches loss, but the plan doesn't name other config consumers (coverage settings, `scripts/*.test.mjs` inclusion, the deploy's `npm run test` gate now running both projects — which makes every deploy depend on workerd). The deploy gate running workerd tests is intended, but it means a workerd/miniflare environment failure blocks all deploys.
- **LOW — the shape pin misses a mirror.** `VERSION_SCHEMA_VERSION = 6` is duplicated at `domain/newRecipe.js:27` (verified; `db.js:5-6` comment names the mirror). The pin imports only `olive-oil.js` per read_first; a drift in the mirror would not trip it.

**Suggestions.**
- Specify the ASSETS fixture/stub for the first workerd test.
- Pin both `VERSION_SCHEMA_VERSION` copies (or add a parity assertion).
- Record in the summary that the deploy's test gate now includes the worker project.

**Risk Assessment: MEDIUM.** The vitest restructuring is the phase's biggest test-infrastructure change; guards are good but two mechanics are left to executor improvisation.

---

## 16-07

**Summary.** The Worker's auth spine: jose verification of the Access JWT, the fail-closed pipeline (403→400→426→405→503→404), GET /api/state with maker creation, plus the real-bundle proof that jose resolves in a staged tree and the Phase 15 walk kept alive. Security design is strong and the ordering improvement over the research (403 before everything) is deliberate and well-argued.

**Strengths.**
- Verified integration points: `worker/index.js:21,25-28` comments mark exactly where the `/api` branch goes; `NEVER_APP_FOLDERS` already holds `api`; current handler calls `env.ASSETS.fetch` first (line 58), so moving `/api` ahead of it is a real, necessary change.
- The fourteen refusal cases (cookie-only, `alg:none`, HS256, wrong aud/iss, expired, service token without email, missing iat/exp) match Cloudflare's documented validation and the research's scratch-run verifier; header-only identity, never the cookie, is enforced by a grep acceptance criterion.
- Pipeline order is a genuine improvement over research Pattern 1 (which put method first): an unauthenticated caller learns nothing about routes or versions. The must-have "[SIGN-02 ordering]" makes it testable.
- The 426-before-405 ordering means a behind device's POST is refused as "update" before it can write — STORE-04's write-side gate exists before Phase 17 needs it.
- Task 3's traced fix to `15-offline-walk.mjs` is accurate: `startServer` (line 136) copies only `worker/index.js` today, and `buildRebuilt` (line ~930) already symlinks `app/node_modules` — the plan reuses a proven pattern, and `stagedWorkerFiles` over `git ls-files --cached --others` handles uncommitted files.
- No-console gate, no-store on every answer, owner bound from the verified token into every statement.

**Concerns.**
- **MEDIUM — A3 (Access actually sends `Cf-Access-Jwt-Assertion` to this custom-domain Worker) is unproven until production.** If absent, every request 403s and every device sits at "Couldn't finish." The plan flags it and 16-15's inside check catches it post-deploy, but there is no pre-deploy probe. This is inherent (can't test Access locally), and the failure is safe (refuse), so acceptable — but it's the phase's biggest single production unknown.
- **LOW — the existing test is an `it.each` over four paths.** Verified `worker/index.test.js:98`: `['/cdn-cgi/access/authorized', '/cdn-cgi/x', '/api/x', '/api']` all expect 404. Only the two `/api` entries may change to 403; the `/cdn-cgi` entries must stay 404 (Access answers them at the edge). The plan names only "/api/x"; a naive edit breaks cdn-cgi coverage.
- **LOW — `GET /api/state` creates the maker row (and, after 16-08, seeds) on first sight.** That means the *first* production request writes centrally — correctly gated by D-06 via the deploy gate, but worth stating that even a "read" route writes, so the D16 approval gate covers it (it does, via 16-14/16-15).
- **LOW — module-level `createRemoteJWKSet` per isolate with 10-minute cache/30s refetch** relies on jose defaults (research-verified); the concurrency truth is a backstop, not a test. Fine.

**Suggestions.**
- Name the `it.each` split explicitly (keep cdn-cgi at 404).
- Add a workerd test that a request with a *client-set* `Cf-Access-Jwt-Assertion` and no valid signature is refused (covers A9's worst case locally).

**Risk Assessment: LOW–MEDIUM.** Excellent security design; residual risk is the production Access behavior, which fails closed.

---

## 16-08

**Summary.** The Worker-written seed (D-01/D-02): generated pre-serialized seed data, a committed ledger, guarded batch seeding, paged GET /api/copy, two-maker isolation, destructive-SQL scans, and the Worker held to the shared contract. The concurrency and never-overwrite proofs are the right ones, and the seed facts check out against the real data.

**Strengths.**
- Seed facts verified by running the code: 8 recipes, 19 versions, 12 batches = 39 records; the only UUID-shaped id is the hard-coded `BATCH_ID = 'b8cc3566-…'` at `data/batch-2026-08-02.js:13`; `seedIfEmpty` writes by put (`store/seed.js:44-46`). No `freshId()` in seed data — the hard requirement holds.
- The guarded `INSERT … SELECT … WHERE … ON CONFLICT DO NOTHING` with the mandatory WHERE (Pitfall 8) and the read-`seed_rev`-first no-write-on-repeat design makes "repeating changes nothing" true by construction, not by D1 accounting — the right response to the docs' silence.
- The ledger test (id never disappears/changes kind/changes `addedIn`) plus byte-for-byte regeneration plus edited-body-survives-rev-bump is a complete D-02 enforcement set.
- Two-maker tests, lowercased-email identity, `maker_id`-in-every-SQL scan with planted breaches, and the contract test with an explicit deviation rule (fix Worker to contract; contract changes only as named deviations) — this is how fake/real drift is actually prevented.
- Limit clamped to 200, malformed paging 400 — input validation present.

**Concerns.**
- **LOW — the flagged assumption misstates D1's query accounting.** "39 seed records fit the free plan's 50 queries per invocation; a later seed above about 45 records needs chunking" conflates statements with queries: the research itself verified `db.batch()` counts as **one** query. The real future constraint is per-batch/statement limits, not 50 queries. As written, the ledger comment will mislead the next seed addition.
- **LOW — seq numbering on later seeds.** The behavior test demands "the next seq" for a rev-2 addition; if the implementation binds the record's index in the *full* list rather than the filtered fresh list, gaps appear (research observed this). The test forces correctness, but the action text ("seq taken from m.seq plus the record's place") is ambiguous about which list "place" indexes.
- **LOW — `ensureSeeded` on every verified request** adds one SELECT per request forever. At one maker and event-driven sync this is noise (research measured), but it's a permanent per-request read; fine for v2.1, worth a comment.

**Suggestions.**
- Correct the chunking comment to reference batch/statement limits.
- Say "place within the records new to this maker" in the action.

**Risk Assessment: LOW.**

---

## 16-09

**Summary.** The device-side first copy without UI: the single fetch module, validate-before-replace orchestration, the protocol-true fake, the written contract, and the rewritten network gate. This plan carries the phase's core data-safety property (nothing half-written) and the POLICY-02 transition, and both are well-designed.

**Strengths.**
- Verified: `networkCalls` at `hosting-repo.test.js:49-51` bans all five APIs today; `envReads` (55–59) allows only `import.meta.env.DEV`; `validateStoreFile` (`transfer.js:686`) requires `app`, `schemaVersion === 9`, and **all** record and reference arrays — so assembling the copy with the device's own reference tables is exactly right, and reusing the one validator set avoids a second validation dialect.
- Failure classification (TypeError→offline, opaqueredirect→signedOut, 426→tooOld, 503→updating, non-JSON 200→failed) matches the Phase 15 spike's observed Safari behavior; treating the SPA fallback HTML as failure is the trap that would otherwise silently "succeed" in dev.
- The dataVersion re-check on every page *before* apply is defense-in-depth beyond the Worker's gate (a stale Worker can't write a newer shape into an older copy).
- Two-repository race, page-N failure snapshots over all stores, progress semantics, and the bounded SW wait are all named tests.
- The gate rewrite is an allow-list of one file with literal `/api/` paths and four planted-breach tests — the strongest form of this rule.
- Contract-first ordering (contract written from 16-07/16-08 must-haves, fake held here, Worker held in 16-08) is a genuine cross-plan strength.

**Concerns.**
- **MEDIUM — the 10-second bounded SW wait will tax every SW-blocked tool context.** `13-board-check.mjs:332` blocks service workers (verified); with `serviceWorkers: 'block'`, `navigator.serviceWorker.ready` never resolves, so each fresh context in the board check and in 16-copy-conform's static states pays the full 10s before D-10 Ready. The plan flags the wait value but not this cost. Suggest resolving `offline: false` early when `getRegistration()`/controller shows no worker can exist, or making the wait injectable in tools.
- **LOW — `runFirstCopy` reads reference tables through the repository but the plan doesn't say what happens if they're empty/damaged.** Boot seeds before the panel (16-10), and `main.jsx:57-60` stops on a damaged table, so the path is guarded upstream — worth one sentence.
- **LOW — the flagged assumption "SYNC-02's probe row is unclassified… stays unresolved in the edge audit"** is honest but leaves a requirements-tracking loose end; fine if the edge audit is the phase's own COVERAGE.md.

**Suggestions.**
- Short-circuit the SW wait when no registration is possible; keep the bounded wait only for the genuine "installing" case.
- State the upstream boot guard explicitly.

**Risk Assessment: LOW.**

---

## 16-10

**Summary.** Wires the first copy into boot and shell (Working/Ready only), builds the never-staged dev entry, and — critically — updates the Phase 13 board check and Phase 15 walks to join fresh devices so earlier tooling keeps passing. Landing the gate and the tool joins in one plan is the right call; the provider-default question is the main gap.

**Strengths.**
- Boot integration verified against `main.jsx`: the gate hooks after `seedIfEmpty`/`readSeedTables` (lines 47–48), never inside the upgrade; StrictMode is real (`main.jsx:63`), so the double-effect guard is necessary and named.
- The dev entry design is safe: separate folder the stage list cannot reach (16-05 stages `app/worker` only), local/private-address-only answers, two fixed test identities, locally minted RS256 tokens through the *production* `handleApi` — the real verifier path is exercised with no test-key path in production code.
- The tool-join insight is correct and verified: `13-board-check.mjs` creates fresh contexts with SW blocked (line 332), and `15-offline-walk.mjs`'s `startServer` copies only `worker/index.js` (line 136) — both would break or fail to resolve jose without this plan's changes. The `{ ip, vars }` extension is the right seam for 16-11/16-12/16-15.
- `routeApi` (SW-blocked contexts) vs dev entry (SW-allowed walks) split matches Playwright's actual reliability constraint.
- Guard mutation: `grep worker-dev deploy.mjs == 0`.

**Concerns.**
- **MEDIUM — `useFirstCopy`'s behavior without a provider is unspecified.** Shell consumes it, and dozens of existing tests mount Shell (or pages) without `FirstCopyProvider`. The acceptance criterion "existing Shell tests pass unchanged" only holds if the context defaults to joined. The plan never states the default; this is the single most likely way this plan breaks the suite on first run.
- **MEDIUM — `startServer`'s scratch-site lifecycle vs joined state.** `startServer` does `rmSync(site)` on every call (verified line ~138), wiping the local D1 under `.wrangler/state`. For 16-15's LAN join→behind restart this is mostly harmless (the iPad's copy lives in its IndexedDB; a behind device gets 426 before any maker lookup), but any scenario needing the *server* to remember the maker across a restart would silently reset. The plan should state that local D1 state is per-site-lifetime.
- **LOW — the 10s SW wait per board-check context** (see 16-09) lands here as runtime cost; `joinDevice` waits for Ready, which under blocked SWs means the full wait.
- **LOW — below-724 handling is flagged as undrawn** (phone work deferred) — consistent with `Shell.jsx:293` (`showUpdate = !below724 && offered`) and `shell.css:1301` (tools folded below 724). Reasonable.

**Suggestions.**
- Specify `useFirstCopy` returns joined when no provider is present (and test it).
- Note the local-D1 reset semantics of `startServer` in the plan and in 16-15's LAN flow.

**Risk Assessment: MEDIUM.** The gate-everything-at-once blast radius is managed well, but the provider default and tool runtime need naming.

---

## 16-11

**Summary.** The behind state: open-time GET /api/state, the attention status item first in the tools, the This device page (undated Reading layout + State block), waiting count, focus/announcer, and Export-while-behind proofs, held to `update-needed.html`. Scope discipline (one state only; five states are Phase 17's) is good; the count-refresh mechanism is the gap.

**Strengths.**
- Shell integration points verified: `.shell__tools` at `Shell.jsx:620`, Update BarButton first at 626–629, `showUpdate` at 293, polite region at 591, `handleExport` at 424 — inserting the status item left of Update is exactly the described change.
- `useNewBuild()` returns `{ offered, busy, refused, take }` (verified `useNewBuild.js:29`) — the two detail variants key off a real surface.
- The Export-while-behind test design (stub `URL.createObjectURL`, capture the Blob, stub anchor click, spy that no non-GET request reaches /api) is a genuine proof of STORE-04's "can still read and Export," not a mock of it.
- Route `/this-device` added to the shell's children, not PLACES — matches `router.jsx`'s structure (verified route table at 148–175).
- The undrawn not-behind page state is flagged for Sid rather than invented.
- Conformance via the dev entry's `DEV_DATA_VERSION 2` is a clean way to manufacture "behind" without touching production.

**Concerns.**
- **MEDIUM — "refreshed when the store revision changes" names a mechanism that does not exist.** Verified: `repository.js` has no revision/subscribe/notify surface, and 16-03 doesn't add one. The "after a save → · 1 waiting" test needs a defined trigger; left implicit, the executor may poll or hook Shell ad hoc. This should be settled here or in 16-03.
- **LOW — the 426-vs-503 interplay in the dev-entry scenario works only by pipeline order.** With `DEV_DATA_VERSION 2` but local `central_meta` still 1, a *current-version* client would get 503 (updating); the behind device gets 426 first because the header gate precedes the meta gate (16-07's order). The plan's scenario is safe, but it's fragile knowledge worth a comment in the conform script.
- **LOW — "Update needed." said once per change** needs a defined edge (behind→unknown→behind on flaky connections counts as changes?). The test names re-render and route change; a reconnect flap is untested.

**Suggestions.**
- Define the count-refresh trigger explicitly (repository event or recount on save/focus).
- Add a comment in 16-behind-conform.mjs explaining why 426 wins over 503 in the dev scenario.

**Risk Assessment: LOW–MEDIUM.**

---

## 16-12

**Summary.** Folds Search/Import/Export into the Tools Bar list from 724–1099 (D-09, option C), with closing rules, Tab order, the Import path, Export-while-behind from the list, and eight-width conformance in both engines. The plan is faithful to the approved boards and honest about the one undrawn variant.

**Strengths.**
- Approval verified (sketch 021 README:5,33,59; sketch 018 README:107; commit `e597739b`) — the plan builds exactly what Mark approved, including Sid's three calls (983 rule, three-line icon, Search current styling).
- Current behavior verified: the three tools render unconditionally in `.shell__tools` (`Shell.jsx:631-645`) and are hidden below 724 by `.shell__tools > .shell__place { display: none }` (`shell.css:1301`), with the hidden file input staying in the tools row — the plan's "below 724 as today" and "file input outside the list" are accurate.
- `useBelow1100` follows the exact `useBelow724` pattern (verified `useBelowDesktop.js:39-46`, including the no-matchMedia guard); `shell.css` already has a `(max-width: 1099.98px)` block at 784 to extend.
- The COMP-04 exception is named and justified (as decision 15 was), and the closing-rule set (route change, width cuts, fly-out, Import error panel互斥) is exhaustive and testable.
- The undrawn bar-without-Update is recorded as measured lines, not failures — the right honesty for a conformance script.
- Import focus return (Tools after picker, Close returns focus to Tools) preserves the existing error-panel focus behavior (`Shell.jsx:389` focusWasInside logic verified).

**Concerns.**
- **MEDIUM — pixel-exact conformance across engines is brittle by nature** (100.2×44 WebKit vs 98.7 Chromium, 125×146 list). This is the project's established practice (15-offer-conform), so it's acceptable, but eight widths × two engines × two states × offered/not-offered is a large matrix; font-loading or token drift will fail it loudly. The risk is executor time, not correctness.
- **LOW — the status item's second phrase at 983 depends on 16-16's clip-pattern span;** dependency is declared (16-11→16-16, and 16-12 depends on 16-11) ✓, but the accessible-name check at 983 must use the computed name, not visible text — the plan says so ✓.
- **LOW — BarList renders only when "joined and below 1100 and not below 724";** during first copy (not joined) the reduced bar has no tools ✓ consistent with 16-10.

**Suggestions.**
- Reuse 16-11's Export spy/stubs rather than re-deriving (the plan already says this — keep it).
- Consider caching the eight-width measurements per engine to keep the script's runtime sane.

**Risk Assessment: LOW–MEDIUM.** Well-specified; the cost is conformance-matrix execution time.

---

## 16-13

**Summary.** The WebKit rung: empty-device copy + real offline reopen, replace over a genuine version-10 profile built by the baseline commit's own controls, two tabs, second identity; plus the written update pattern (STORE-06). The old-profile test is the phase's strongest end-to-end proof; the service-worker update dance is the one unspoken complication.

**Strengths.**
- Baseline verified: `38c7c158` exists, its `app/src/store/db.js` has `DB_VERSION = 10`, and the app tree is unchanged from it to HEAD — so "the build of 38c7c158" is genuinely the pre-phase app.
- The old-profile scenario is exactly right: device-only recipe must vanish, kept plan draft on a seed version must survive (seed ids fixed → in the central copy → `draftMatchesVersion` passes), reference tables intact. This proves SYNC-02 and STORE-06's "tried on a copy in the old shape" in the engine that matters.
- Reuses verified helpers: `startServer`, `freePort`, `check`, `tally`, `makeBuildB` all exported from `15-offline-walk.mjs` (lines 100–136, 286).
- The update-pattern note content (classify screens/new-store/shape; migration before upload; 503 covers the gap; old-shape trial both sides; Time Travel undo) matches STORE-06 and the deploy mechanics 16-05 builds. Conventions pointer hand-mirrored, never `generate-claude-md` ✓.
- Second identity checked through local D1 row counts, no emails selected — privacy-clean.

**Concerns.**
- **MEDIUM — the old→new build swap must go through Phase 15's Update offer.** The old build registers a service worker that precaches it (`sw.js:25` `precacheAndRoute`); serving the new build at the same origin does *not* auto-reload — OFFL-02 forbids that. The walk must press Update (which flushes kept drafts via `takeNewBuild({ flush })`, verified `useNewBuild.js:21`) or unregister the SW. The plan references the `--update` pattern but never names this step; an executor who just reloads will keep seeing the old build and the test will fail confusingly. The draft-flush ordering also matters for the "kept draft reopens" assertion.
- **LOW — scratch folder naming.** The plan says "scratch folder sprinkles-16," but the imported `startServer` uses `SCRATCH = sprinkles-15` (`15-offline-walk.mjs:93`). Sites will land under sprinkles-15 unless parameterized. Cosmetic, but the plan's claim is inaccurate.
- **LOW — `--old-profile` builds via `git archive` + main's node_modules;** the baseline's lockfile matches main's installed tree only because 16-02 added packages without moving versions (its nothing-moved check guarantees this) — a nice implicit interlock worth noting.

**Suggestions.**
- Name the Update-offer step (or SW unregister) in `--old-profile` explicitly, and assert the kept draft was flushed before the replace.
- Fix the scratch-folder claim or parameterize SCRATCH.

**Risk Assessment: LOW–MEDIUM.**

---

## 16-14

**Summary.** Provisioning after D16 approval: probe the token first, ask Mark only for what Claude cannot do (AUD tag, exports, token permission only if the probe fails), create the remote D1, write real values into config and the hosting pin. The ask-only-what's-needed discipline and the export-first hard gate are well done.

**Strengths.**
- D-06 precondition is explicit and checked (`16-RECORD.md "## D16 approval"` filled) — no central write before approval.
- Probe-before-ask (`cf.mjs d1 list`) means the token row is written only if needed — respects Mark's time and the "edit, don't replace" token rule (D-11).
- Export-first is a hard gate on the deploy, answered by Mark, matching the ROADMAP note and decision 4 (no Export prompt in-app; the row is the prompt).
- The chicken-and-egg of reading an existing database's id ("only after the binding names it, or from d1 list") is handled.
- No account id/email in rows or record; the AUD and database_id are correctly treated as non-secrets (consistent with `TEAM_HOST` already committed at `deploy-checks.mjs:8`).
- Migrations deliberately NOT applied here — the first remote write is part of an announced deploy (16-15). Good ceremony.

**Concerns.**
- **MEDIUM — a wrong AUD tag is only caught post-deploy.** If Mark copies the wrong application's tag, every production request 403s and every device sits at Couldn't finish. There's no cheap pre-deploy validation (inherent — needs a real token), and the first-copy rows catch it, but the plan could add a dashboard cross-check step ("the application's domain is sprinkl.es") to the AUD row to reduce the chance.
- **LOW — `EXPECTED_CONFIG` pins the exact AUD/database_id values,** so any future rotation requires a test edit in the same commit. Intentional (the pin is the point), but worth a comment in the test so a future editor doesn't "fix" it loosely.
- **LOW — gating D1 *creation* on the export answer is stricter than necessary** (an empty database replaces nothing). Harmless, and arguably good ceremony; no change needed.

**Suggestions.**
- Add "confirm the application's domain reads sprinkl.es" to the AUD row's steps.

**Risk Assessment: LOW.**

---

## 16-15

**Summary.** The phase close: one check script running everything to PHASE16 PASS, the first announced data-API deploy, end-of-phase device rows walked in WebKit first, the LAN join→behind two-step with server lifecycle management, and the production measurements (A1/A3/A5/A10) recorded. Ambitious orchestration, mostly well-specified; the inside-check row and the external PRODUCT.md dependency are the weak points.

**Strengths.**
- The check script aggregates every artifact the phase builds (both projects, board specs incl. 16-16's and 16-17's, three conform scripts, both Phase 15 walks, all four first-copy modes, row check, POLICY-03 sweep) — dependency-complete via the wave graph.
- The LAN two-step is correctly reasoned: a device must join before it can be behind (a `DEV_DATA_VERSION 2` entry answers 426 to the first copy itself → Too old), so join-then-restart-at-same-origin is the only way to show R4_Behind on the iPad over plain http; D-10's Ready-without-offline-sentence is exactly what the iPad will see. Server lifecycle across session pauses is named in the handoff — mature orchestration.
- Deploy ceremony matches Phase 14 D-09/D-10/D-21: announced, from main, log lines pasted, todo rows closed only after the build using them lands.
- Rows walked in WebKit first with a per-row record of what WebKit cannot reach (hosted login, Wi-Fi, dashboard) — honest UAT preparation.
- Read-back via `cf.mjs` selects only `data_version` and a maker count, no emails.

**Concerns.**
- **MEDIUM — `check-api-inside` is fragile as written.** Opening `https://sprinkl.es/api/state` in the address bar sends no `X-Sprinkles-Data-Version`, so the Worker answers **400 `{"error":"dataversion"}`**, not the 200 state body (16-07's pipeline, verified order). The row's Expect ("a short JSON line naming dataversion") accidentally matches the 400 error word — it proves A3 (the assertion arrived and verified; otherwise 403 signin or the login page), but it does not prove the signed-in 200 path, and success criterion 4 asks for *scripted* inside requests. The 200 path is proven by the first-copy device rows, so coverage exists — but the row should say exactly what JSON and status to expect, and ideally use a scripted fetch (devtools console snippet in the row steps) with the header to show 200 and without to show 400.
- **MEDIUM — PHASE16 PASS depends on an out-of-graph step:** Sid's Impeccable `document` edit of `PRODUCT.md:13,119` (verified both still call D16 open/provisional). The plan makes it a stop-and-report precondition, which is correct, but no plan owns driving it to completion; it's orchestrator folklore between 16-01's output and 16-15's precondition.
- **LOW — `startServer` wipes the scratch site (and local D1) on restart** (see 16-10). For the LAN behind-step this is harmless (426 precedes maker lookup; the iPad's copy is in its own IndexedDB), but the plan should say so, since "the iPad keeps its origin and its joined copy" is only half the story — the server forgets the maker.
- **LOW — A5 (CPU < 10 ms) is a dashboard row, not a scripted measurement;** fine as UAT, but a 1102 error would surface first in the first-copy rows anyway.

**Suggestions.**
- Rewrite `check-api-inside` as a scripted console fetch with explicit expected statuses (400 without header, 200 with `X-Sprinkles-Data-Version: 1`).
- Add an orchestrator checklist item (or a Mark's List row) for Sid's PRODUCT.md step so the precondition has an owner.

**Risk Assessment: MEDIUM.** Orchestration-heavy with two soft spots; the deploy itself is well-gated by everything upstream.

---

## 16-16

**Summary.** The two library amendments the behind surfaces need: the undated Reading layout (decision 44) and the status item's second phrase hidden from 983 down but kept in the accessible name. Small, board-held, correctly sequenced before 16-11.

**Strengths.**
- Verified current code: `ReadingLayout.jsx:21` unconditionally renders `<p className="sc-date">{date}</p>` and the root is always `sc-read` — the plan's description is exact; `StatePanel` already takes `titleRef`/`count`/`actions` (verified signature), so 16-10/16-17 compose existing pieces.
- Decision 44 approval verified (sketch 018 README:99; sketch 021 README:52,74); `round-4-amendment.html` exists; the "As built, with an empty date line" cell is correctly named as not-a-target.
- The clip-pattern reuse (`.visually-hidden` in `app.css`, `--app-size-visually-hidden` token) keeps the second phrase in the accessible name with no new token — the right accessibility mechanism, and the 983.98 cut matches the board.
- The flagged assumption about the screen-reader "This device" prefix (README line 108 vs the boards' markup) is exactly the kind of discrepancy that should go to Sid, not be silently built.
- Privacy page unchanged guard (`git diff PrivacyPage.jsx` empty) protects the dated variant.

**Concerns.**
- **LOW — `BarStatusItem.test.jsx` already exists** (verified in `app/src/ui/library/`); the plan's "write the tests first in BarStatusItem.test.jsx" reads as creating a new file. It must extend the existing suite, not replace it. The files_modified list is correct; the action wording is loose.
- **LOW — the component's header comment says "placement and its Tab order are Phase 17"** (verified `BarStatusItem.jsx:17`); the plan updates it to Phase 16 ✓ — good hygiene, easily missed.
- **LOW — hiding " · N waiting" visually from 983 down while the *announcer* says "Update needed." once** means a screen-reader user at narrow widths gets the count in the link name but not in the announcement; consistent with the board, but worth a line in the UAT rows.

**Suggestions.**
- Say "extend the existing BarStatusItem.test.jsx."

**Risk Assessment: LOW.**

---

## 16-17

**Summary.** Completes the panel: Stopped with Try again, Too old with/without Update, D-10's honest Ready, focus and spoken lines, two tabs, and full board conformance. The split from 16-10 is sensible (context size), and the all-or-nothing retry property is properly inherited rather than re-implemented.

**Strengths.**
- Board words verified present in `getting-your-copy.html` ("Couldn't finish", "Your copy is on this device" — both greps hit); the plan ships the board's words, no others.
- Try again re-runs `runFirstCopy` from after 0 and relies on 16-09's single all-or-nothing apply — the threat register correctly identifies that the safety lives in the earlier plan and tests the composition (stores unchanged after stop; copy stored once after retry).
- D-10 is tested in the exact environment that triggers it (jsdom has no service worker → offline false → Ready without the offline sentence, "Ready." spoken alone) with a guard mutation naming the branch. This is a requirement-grade test of an honesty property.
- The SW-blocked/static vs dev-entry/Ready split for conformance matches the verified Playwright constraint (`13-board-check.mjs:332`), and `makeBuildB` (verified export at `15-offline-walk.mjs:286`) is the proven way to manufacture an offered build for Too-old-with-Update.
- Focus on arrival and each state change (decision 30) and once-per-change announcements are named tests, not prose.

**Concerns.**
- **MEDIUM (inherited) — the 10s SW wait under blocked service workers** applies to every static-state context here too (see 16-09/16-10); the conform script's runtime will carry it unless the wait short-circuits.
- **LOW — "Too old" with Update pressed calls `useNewBuild().take`,** which reloads onto the new build; after reload the device is still not joined and re-enters the flow at the new DATA_VERSION. The plan doesn't test the *post-take* re-entry (the walk modes cover current-version joins, and 16-15's LAN flow covers behind-joined, but Too-old→Update→copy is only covered end-to-end if a walk mode does it). Consider one mode or conform step: DEV_DATA_VERSION 2 join attempt → Too old → take build B → copy succeeds.
- **LOW — D-10's spoken "Ready." alone is a flagged assumption** (no new words rule); reasonable, but it's an interpretation Mark hasn't seen — worth a line in the UAT notes rather than a new row.

**Suggestions.**
- Add the Too-old→Update→Ready end-to-end path to a walk mode (it's the one first-copy end not currently walked end-to-end).

**Risk Assessment: LOW.**

---

# Cross-plan assessment

*(All 17 plan ids above have their own section; this summary follows them.)*

**Dependency ordering.** The wave graph is consistent: every cross-plan artifact (contract, fake, seed.generated, dev entry, `{ip,vars}` options, library pieces, board specs) is produced before its consumer, and the two same-wave pairs (16-07/16-09, 16-11/16-17) are coupled only through plan text and downstream contract tests, with an explicit deviation rule. The one ordering fact worth restating: **16-05's config gate makes main undeployable from wave 1 until 16-14 (wave 9)** because `wrangler.jsonc` lacks `d1_databases` entirely until 16-06. This is acknowledged in the plans but is the largest operational risk in the phase.

**Goal achievement.** All five success criteria are covered by named, verified mechanisms: D16-before-any-write (16-01→16-14 preconditions), replace-never-merge with honest Ready (16-03/09/10/17 + walks + device rows), seed-once-in-any-order (16-08 workerd concurrency + ledger), refuse-unverified + per-maker isolation (16-07/08, outside checks + inside row + local second identity), and behind-device update gating with the written pattern tried on an old-shape profile (16-06/11/13). The plans build exactly the phase's scope — no sync sending, no five states, no phone work — and the scope lines are enforced by tests and scans, not prose.

**Top findings, ranked:**
1. **MEDIUM-HIGH:** nine-wave deploy freeze with no hotfix path (16-05). Consider gating on the staged Worker's `/api` content or documenting an emergency override.
2. **MEDIUM:** unspecified waiting-count refresh mechanism (16-03/16-11) — `repository.js` has no revision/event surface; name one.
3. **MEDIUM:** `useFirstCopy` provider-less default unstated (16-10) — the likely first-run suite breakage.
4. **MEDIUM:** `check-api-inside` row expects ambiguous JSON; the address-bar visit actually gets 400 `dataversion` (16-15) — make it scripted with explicit statuses.
5. **MEDIUM:** old-profile walk must take the Phase 15 Update offer (SW precache) — unspoken (16-13).
6. **MEDIUM:** 16-01's decide rows offer requirement-violating / phase-invalidating options.
7. **MEDIUM:** production unknowns A3 (Access header) and A10 (unattended remote migration) fail safe but are first touched at the announced deploy; the 10s SW wait taxes every SW-blocked tool context (16-09/10/17).
8. **LOW cluster:** 16-03's inverted idb-seam prohibition; 16-08's statements-vs-queries chunking comment; 16-07's `it.each` cdn-cgi split; 16-16's existing test file; 16-13's scratch-folder name; the `VERSION_SCHEMA_VERSION` mirror in `newRecipe.js:27` outside the shape pin; Sid's PRODUCT.md step as an out-of-graph gate.

**Overall risk: MEDIUM.** The engineering quality is high — claims trace to real code, safety properties are test-enforced with planted breaches and guard mutations, and the destructive step (replace) is wrapped in approval, export, validation, transaction, and walk-mode gates. The risks are operational (deploy freeze, orchestration of Mark/Sid steps) and a handful of unspecified mechanisms, all fixable with small plan amendments before execution.


---

## OpenCode Review (opencode-glm)

I'll verify the plans' claims against the repository before writing findings.
# Phase 16 plan review

I checked each plan against the repository at `294c13ce` (`app/` is unchanged since `38c7c158`, the commit every acceptance criterion is pinned to). Line references below are from the working tree unless a plan is quoted.

**Overall: HIGH risk until four plan changes are made.** The plans are well grounded in the code and almost every cited line number is accurate. Four problems need fixing before execution:

1. The "behind" path cannot work as planned, because of a conflict between 16-07 and 16-10.
2. The policy link on the first-copy panel leads back to the panel.
3. Nothing says what happens to `npm run dev` and static serving once the panel exists.
4. 16-01 asks Mark to decide things the context already settled or delegated, and two of the answers would break later plans.

## Cross-cutting findings

These affect more than one plan and are the ones to fix first.

### A. The "behind" demonstration answers 503, not 426 (HIGH; 16-07, 16-10, 16-11, 16-12, 16-15)

- **What the plans say:**
  - 16-07 makes the Worker answer `503 error updating` when `central_meta.data_version` differs from `options.dataVersion`, and tests that.
  - 16-10's dev entry passes `dataVersion from env.DEV_DATA_VERSION when set`.
  - 16-11, 16-12 and 16-15 all restart the dev entry with `DEV_DATA_VERSION 2` and expect 426, so the device reads "Update needed".
- **Why it fails:** migration 0001 writes `data_version = '1'` into `central_meta` (16-06 Task 2). With the dev entry at 2, the Worker sees 1 ≠ 2 and answers 503 before any route runs.
- **Effect on the device:** 16-09 maps 503 to `updating`, so the first copy ends stopped ("Couldn't finish") and `checkOnOpen` returns `unknown`.
- **Scope:** every "Update needed" test, both conformance scripts and both LAN rows are affected.
- **Not covered elsewhere:** neither 16-10 nor `16-PATTERNS.md` has the dev entry or `startServer` write `central_meta`.
- **Fix:** have the dev entry set `central_meta.data_version` to its `DEV_DATA_VERSION` at startup through `env.DB`. It is never staged, so this is safe. Add it as a must_have in 16-10 and a test in 16-11.

### B. The policy link on the panel is a dead end (HIGH; 16-10, 16-17)

- **The board links to `/privacy`:** `getting-your-copy.html` carries `href="/privacy"` twice.
- **The plan blocks that route:** 16-10 says "every address shows the Getting your copy panel in the page's place", and 16-17 tests that the panel stands "at /, /notebook and /privacy alike".
- **Result:** "Privacy and network policy" on the Working and Stopped states navigates to the same panel.
- **Why it matters:** the first request fires on mount, so the policy is the only explanation on screen while the device's records are about to be replaced.
- **Fix:** exempt `/privacy` from the reduced shell, so the policy page renders with the reduced bar. Add a test that the link leads to the policy.

### C. No bypass for local and static serving (HIGH; 16-09, 16-10, 16-17)

- **What breaks:** after 16-10, any build served without the Worker meets the panel. `/api/copy` then returns HTML or 404, which 16-09 treats as a failure, so the device sits at "Couldn't finish".
- **Affected:** `npm run dev`, `vite preview`, and the old LAN preview origin.
- **Existing copies:** `ROADMAP.md:108` says the copies at the preview address are "a different origin, and nothing in v2.1 touches them". Serving any v2.1 build there makes those records unreadable and unexportable in the app, even though nothing deletes them.
- **What the research said:** `16-RESEARCH.md:523` calls for a bypass under `import.meta.env.DEV`. No plan mentions it; a grep of the plan files finds `import.meta.env.DEV` only in the research and patterns files.
- **Fix:** decide and plan one of two things. Either a DEV-only bypass in `main.jsx` (the only env read the gate allows, `hosting-repo.test.js:58`), or a written rule that local use goes through the dev entry. Add a note to `CONVENTIONS.md` in 16-13 either way.

### D. Main cannot be deployed for most of the phase (MEDIUM; 16-05, 16-06)

- **Cause:** 16-05's config gate refuses a config without `d1_databases` and `vars`, and 16-06 then writes a placeholder `database_id` that the gate also refuses. Real values arrive only in 16-14 (wave 9).
- **Effect:** no hotfix can reach `sprinkl.es` for waves 2 to 9. Both plans say so in their output notes, but neither states a recovery path.
- **Fix:** record an emergency path in 16-05's summary, such as "a hotfix deploys from the last commit before 16-06". Alternatively, make the gate apply only when the staged tree holds `worker/api.js`.

### E. Brittle acceptance greps that punish accurate comments (LOW; 16-07, 16-13)

- **16-07:** `grep -ci 'CF_Authorization\|cookie' app/worker/auth.js -eq 0` fails if the file carries a comment saying it never reads the cookie, which is what the plan itself describes.
- **16-13:** `grep -c 'sprinkl.es' 16-first-copy-walk.mjs -eq 0` fails on a header comment saying the walk never touches `sprinkl.es`.
- **Fix:** strip comments first (the `stripComments` helper in `hosting-repo.test.js:19` already exists), or check for the call rather than the word.

## 16-01

**Summary:** The register work is accurate and the file edits are pinned to real lines. The plan's decision checkpoint is the problem: it puts two questions to Mark that the context had already settled or delegated.

**Strengths**
- Every cited line is right: the table row at `03-decision-register.md:22`, prose at lines 30, 104 and 417, the section at line 429, and "storage question stays open" only at line 104.
- Baselines match: four `Accepted as revised`, two `Supersedes:` lines.
- "Provisional" appears where the plan says: `PROJECT.md:131`, `.claude/CLAUDE.md:17`, and `PROJECT.md:86`, `:123`, `:146`.
- `PRODUCT.md` lines 13 and 119 both still call D16 open, as the output note says.

**Concerns**
- **HIGH: the checkpoint reopens D-03.** D-03 is locked as "its own number, separate from the database version and the build", yet option `file-number` is offered.
- **HIGH: the schema question is delegated.** The context lists "table and key names" and "names and starting value" under Claude's Discretion, to be picked before the first migration.
- **HIGH: two answers have no replanning path.**
  - `file-number` breaks 16-07 (tests hard-code `dataVersion 1`), 16-10 to 16-12 and 16-15 (`DEV_DATA_VERSION 2`), and 16-15's read-back of `data_version 1`. Only 16-06 has a branch for it.
  - `table-per-kind` breaks the copy route, the contract and the fake in 16-08 and 16-09, not just 16-06.
- **MEDIUM: the register says "Settled" before approval.** Task 1 changes the table row and three prose lines while the section status reads "Proposed". That lands on main before Mark answers.
- **LOW: the threat model overstates the row check.** It says 16-row-check refuses "an address, account id or token". The copy source (`15-row-check.mjs:11-12`, `:98`) refuses only emails, 32-hex words and `CLOUDFLARE_API_TOKEN`. It does not catch a UUID database id or a 64-hex AUD tag.

**Suggestions**
- Keep the `look-d16-settled` row only.
- Record the protocol and the schema names in `16-RECORD.md` as Claude's choices under the context's discretion, and mention them in the look row's detail.
- Move the table row and the three prose lines to Task 3, after approval.
- If both questions stay, add a stop-and-replan clause naming every affected plan.

**Risk:** MEDIUM for the file edits, HIGH for the checkpoint.

## 16-02

**Summary:** A careful pin plan that follows the Phase 13 precedent. Its only soft spot is how an executor's worktree resolves the new packages.

**Strengths**
- The versions match the research and `package.json` (vitest 5.0.0, wrangler 4.169.0); neither package is present yet.
- `--package-lock-only` followed by a `--no-save` fill in the main checkout repeats `13-02-SUMMARY.md:22`.
- The "nothing already locked moved" check against `38c7c158` is a real guard.
- The install-script check before any install is a blocking human gate, as the research asked.

**Concerns**
- **MEDIUM: worktree resolution is unverified.** From 16-06 on, `vitest.config.js` imports the plugin at load time. If an executor's worktree has no `node_modules` of its own, every `npx vitest run` fails before any test runs. The plans never say how worktree `node_modules` is provided.
- **LOW:** the blocking human checkpoint sits in wave 1, so 16-06 waits on Mark's npm check.

**Suggestions**
- Add a precondition to 16-06 that the worktree running the suite resolves both packages, with a one-line check.
- Move the checkpoint before the wave starts if possible.

**Risk:** LOW.

## 16-03

**Summary:** The strongest plan in the set. The repository changes fit the existing code exactly.

**Strengths**
- The guarded-create approach fits `db.js`: stores are created with `contains` guards at lines 45 to 75, and the drafts store's key is `versionId` (`db.js:62`), as the plan assumes.
- The reset block (`db.js:36-40`) uses `deleteObjectStore`, not `.clear(`, so the "no `.clear(` in db.js" acceptance criterion holds today and after.
- The pinned test is where the plan says: `db-upgrade-10.test.js:118`. The other tests in that file already read `DB_VERSION`, so they keep working at 11.
- `draftMatchesVersion` returns false for create and edit drafts (`draft.js:316`), and `draftMatchesCreate` and `draftFamily` exist at lines 535 and 557. The drafts rule can be pure as planned.
- All-or-nothing apply, the two-tab race and the old-shape proof are each a named test.
- `syncState` leaving out `makerId` is flagged. That is acceptable, because adding it later needs no database version bump.

**Concerns**
- **LOW: the waiting count on a never-joined device.** Every record has no base, so the count equals the record count. The status item only shows when joined and behind, so nothing is displayed wrongly today; the test should pin this.
- **LOW:** the pin test in 16-06 reads `olive-oil.js:14` only, while `newRecipe.js:27` holds its own `VERSION_SCHEMA_VERSION = 6`. That belongs to 16-06 but is noticed here.

**Suggestions**
- Add a test that `waitingCount()` is only read when `deviceSyncState()` exists, or document that the number is meaningless before joining.

**Risk:** LOW.

## 16-04

**Summary:** Well grounded. The board and the approval exist, and the acceptance criteria protect the shell.

**Strengths**
- `round-4-bar-list.html` exists, and decision 45 is recorded as approved at `018-control-library/README.md:107`, written in `e597739b` as the plan says.
- `13-board-check.mjs` takes several specs plus `--selftest --complete` and reads `PROBE_DIST` (lines 6-8, 45-47), so the verify command is valid.
- `--app-z-import-errors` is defined (`tokens.css:415`).
- The guard `grep -c 'BarList' app/src/ui/Shell.jsx -eq 0` keeps this plan from touching the bar.
- A library file may use a router `Link` under `tabindex-scan.test.js` (library files are exempt; `Shell.jsx` is on the frozen list at line 113), so the component design passes the scan.

**Concerns**
- **LOW:** the `/components` title reads "45 · The Bar list · proposed", but the decision is approved. The board predates approval and still says "proposed"; the page should not.
- **LOW:** the focusout behaviour depends on an unverified WebKit assumption (a tap blurs with no related target). It is flagged, and the tests will show it.

**Suggestions**
- Title the section "45 · The Bar list" or add a note that the board's wording predates approval.

**Risk:** LOW.

## 16-05

**Summary:** The deploy changes are correct and well tested, including a real dry-run bundle. The cost is the deploy freeze in finding D.

**Strengths**
- The starting point is as described: `deploy.mjs:213-217` stages a fixed list of two files.
- `childEnv`, `stageDigest` and `holdsSecret` exist in `deploy-checks.mjs` (lines 237-259).
- `classifyOutside` already fails a main-target answer that is not a redirect to the team host (`deploy-checks.mjs:62-88`), so adding the two `/api` targets needs no new classifier.
- A real `wrangler deploy --dry-run` before any Keychain read closes the "migrated but never uploaded" window.
- `cf.mjs` is allow-listed and refuses every write statement.

**Concerns**
- **MEDIUM:** the deploy freeze (finding D).
- **LOW:** BUNDLE in the deploy duplicates `deploy-bundle.test.mjs`, which the suite gate already runs. This is acceptable because the deploy stages from the commit while the test stages from disk.
- **LOW:** `wrangler d1 migrations apply --remote` running unattended is assumed (A10), not proven. A failure stops before upload, so the risk is contained.

**Suggestions**
- Add the emergency deploy path to the summary (finding D).
- Have MIGRATE record whether a prompt appeared.

**Risk:** MEDIUM, mostly for what it does to main.

## 16-06

**Summary:** A small, well-scoped structural step. The config is flat today, so moving to projects carries little hidden state.

**Strengths**
- `vitest.config.js` holds only `environment: 'node'`, so the project split loses nothing.
- The shape numbers are confirmed: `STORE_SCHEMA_VERSION` 9 (`transfer.js:63`), `VERSION_SCHEMA_VERSION` 6 (`olive-oil.js:14`), `BATCH_SCHEMA_VERSION` 4 (`batch.js:21`).
- `EXPECTED_CONFIG` and `configProblems` are at `hosting-repo.test.js:26-44`, and the plan changes them deliberately rather than loosening them.
- The migration has no DROP or DELETE, which the acceptance grep enforces.

**Concerns**
- **MEDIUM:** the placeholder `database_id` in main's `wrangler.jsonc` is what makes main undeployable until 16-14 (finding D).
- **MEDIUM:** the worktree resolution of the plugin (see 16-02).
- **LOW:** the shape pin misses the duplicate constant at `newRecipe.js:27`.
- **LOW:** `index.workers.test.js` depends on an ASSETS binding from `./dist`. The research found the plugin did not need the folder, but a missing `dist` in a clean checkout is not tested for.

**Suggestions**
- Read both constants in the pin, or have `newRecipe.js` import the one from `olive-oil.js`.
- State in the summary that main is undeployable from here until 16-14.

**Risk:** MEDIUM.

## 16-07

**Summary:** The pipeline order is sound and the refusal tests are thorough. The plan is one half of finding A and carries the diagnosability gap below.

**Strengths**
- `worker/index.js:21-28` has the comment and `NEVER_APP_FOLDERS` exactly where the plan puts the `/api` branch.
- A 403 before any other check means an unauthenticated request learns nothing about which paths exist.
- `handleApi(request, env, options)` with injected keys lets the dev entry exercise the production verifier unchanged.
- The change to `15-offline-walk.mjs` is feasible: `startServer` (line 136) copies only `worker/index.js` today, the file exports its helpers, and it guards direct execution at line 965.

**Concerns**
- **HIGH:** the 503 rule conflicts with the dev entry's `DEV_DATA_VERSION 2` (finding A).
- **MEDIUM: a production misconfiguration would be invisible.**
  - The Worker logs nothing and `verifyAccess` returns null with no reason.
  - A wrong AUD tag or a missing header (assumption A3) gives every device a 403.
  - The client treats 403 as a plain failure, so the panel says "Check the connection, then try again."
  - The only check is `check-api-inside`, which is manual and runs after the deploy.
- **LOW:** the brittle `cookie` grep (finding E).
- **LOW:** the acceptance criterion naming `05ed723f` differs from the `38c7c158` baseline used elsewhere.

**Suggestions**
- Return a reason word in the 403 body (`no-token` or `bad-token`, with nothing personal in it), and map 403 to its own client kind in 16-09.
- Have the orchestrator run the inside check immediately after `DEPLOY PASS` in 16-15, before any row goes to Mark.

**Risk:** MEDIUM.

## 16-08

**Summary:** A solid design, verified in the research and well tested. The contract test tying the Worker to the fake is the best cross-plan link in the set.

**Strengths**
- `seedRecipeGroups` is exported (`seed-recipes.js:87`) and the research found all 39 ids fixed.
- The guarded insert always carries a `WHERE`, which avoids the parser problem the research warns about.
- The ledger and the byte-for-byte regeneration test make "a seed id is never reused" enforceable.
- The scan tests each have a planted-breach case.
- The flagged note that about 45 records is the practical ceiling is useful.

**Concerns**
- **MEDIUM:** `ensureSeeded` runs on every verified request, so the read of `seed_rev` is one extra query per request. It is fine against the free limits, but the daily count belongs to Phase 18 (STORE-05) and should be noted there.
- **LOW:** the plan stages `seed-ledger.json` and a 255 KB generated file into the Worker. That is well under the size limit but doubles the seed in the repository.

**Suggestions**
- None required. Record the request count per sync as an input to Phase 18.

**Risk:** LOW.

## 16-09

**Summary:** The device side is careful: validate everything, then replace in one transaction. The network gate rewrite is precise. It shares finding C with 16-10.

**Strengths**
- The gate today is a single regex over `app/src` (`hosting-repo.test.js:48-51`), and the rewrite keeps an allow-list of one file with planted breaches.
- `validateStoreFile` is at `transfer.js:686` and already handles `schemaVersion`. Reusing it for the copy means one validator serves import and sync.
- `redirect: 'manual'` and the offline, signed-out and failure kinds match the behaviour the Phase 15 spike observed.
- The fake and the contract are plain data, so the Worker can be held to the same cases in 16-08.

**Concerns**
- **MEDIUM:** a 403 from the Worker (not from Access) is treated as a generic failure (see 16-07).
- **LOW:** `client.js` must have a literal or template path starting `/api/`. The gate should accept a template literal whose text starts with `/api/`, which the plan says but should test explicitly.

**Suggestions**
- Add a `refused` kind for 403 and say what the panel does with it.

**Risk:** LOW.

## 16-10

**Summary:** The boot hook and the reduced bar are described accurately. This plan carries findings A, B and C, which makes it the one most in need of amendment.

**Strengths**
- The boot order is right: the join state is read after `seedIfEmpty`, outside the upgrade callback.
- The changes to `13-board-check.mjs` and `15-offline-walk.mjs` land in the same plan as the panel, so no tool is broken between plans.
- The guard against staging `worker-dev` is explicit.

**Concerns**
- **HIGH:** the dev entry does not update `central_meta` (finding A).
- **HIGH:** `/privacy` shows the panel (finding B).
- **HIGH:** no bypass for local and static serving (finding C).
- **MEDIUM: no service worker on the LAN.** `startServer` today binds `127.0.0.1` only (`15-offline-walk.mjs:146`). Adding an `ip` option is straightforward, but the walk then runs against plain http for the LAN rows, where the service worker never registers. That is handled by D-10; it just needs to be stated.
- **LOW:** below 724 is "not drawn" and unchecked, but the panel will show there (see 16-15).

**Suggestions**
- Add the `central_meta` write to the dev entry.
- Exempt `/privacy`.
- Plan the DEV bypass or the written rule.
- Add a WebKit pass of the panel at 390 wide with no layout claims.

**Risk:** HIGH until amended.

## 16-11

**Summary:** The bar placement and the page match the approved round 4 boards. Everything here depends on finding A being fixed.

**Strengths**
- `BarStatusItem.jsx:17` says placement is Phase 17's, and the plan updates that comment as D-09 requires.
- The Update button's position (`Shell.jsx:293`, `:626`) and the tools container (`:620`) are where the plan says.
- The behind-device Export test proves STORE-04's "can still read and Export" in jsdom.
- The status item is built for one state only, with the other four left to Phase 17. That is the minimum the context allows.

**Concerns**
- **HIGH:** the behind state depends on the dev entry answering 426 (finding A).
- **LOW:** `/this-device` when not behind shows a title only. This is flagged for Sid.
- **LOW:** `checkOnOpen` runs on every open, including offline. A failed request changes nothing on screen, which is right for this phase.

**Suggestions**
- After fixing finding A, add a workerd test in this plan: the dev entry at `DEV_DATA_VERSION 2` answers 426 to a request carrying header 1.

**Risk:** MEDIUM.

## 16-12

**Summary:** A faithful build of option C, approved by Mark. It is the largest visible change of the phase on the iPad in portrait, and it is well covered by tests and conformance.

**Strengths**
- Approval is recorded: `021-sync-in-the-bar/README.md:5`, `:33`, `:59`.
- The 1099.98 cut already exists in `shell.css:784`, and the 983.98 cut in `useBelowDesktop.js:78`.
- The import error panel's z-index is at `shell.css:220-222`.
- The README's gaps are carried as flagged assumptions: the bar without Update is not drawn, and the comparison section is not a target.

**Concerns**
- **MEDIUM:** the first phrase only, from 983 down, is checked for its accessible name but not by a screen reader.
- **LOW:** Search, Import and Export disappear from the bar between 724 and 1099 for every existing page. This is a named exception to COMP-04 and approved, so it is not scope creep. The device row for the iPad in portrait should say so.

**Suggestions**
- Have the portrait row press Export from Tools as well as opening the list.

**Risk:** LOW.

## 16-13

**Summary:** The right rung of the test ladder, with a real older profile. One mode has an unstated step, and the walk helpers it imports are real.

**Strengths**
- `15-offline-walk.mjs` exports `startServer`, `freePort`, `check` and `tally`, and guards direct execution (line 965), so importing it is safe.
- The build of `38c7c158` is made from a `git archive` in a scratch folder, and the plan checks the tree is clean afterwards.
- The update-pattern note covers the six points the research lists.

**Concerns**
- **MEDIUM: `--old-profile` cannot reach the new build by a plain reload.**
  - The old build installs the Phase 15 service worker, which precaches build A.
  - Serving build B at the same origin offers Update (`Shell.jsx:293`) and never reloads on its own.
  - The plan says "reload"; the walk must press the offered Update, as the existing `--update` mode does (`waitForUpdate`, `15-offline-walk.mjs:319`).
  - Update also flushes kept drafts first, which is what puts the plan draft in the store before the first copy.
- **LOW:** the old build's Worker is a single file with a config that has no D1 binding. The mode stages that site itself, so the `node_modules` link rule must be repeated there. The plan says so in a parenthesis; make it a step.

**Suggestions**
- State the Update press in `--old-profile` and assert the kept draft was flushed before the reload.

**Risk:** MEDIUM.

## 16-14

**Summary:** The provisioning order is right: probe, ask only for what cannot be done by code, create, record. Two details need tightening.

**Strengths**
- Nothing in the plan runs before the D16 approval section is filled, which honours D-06.
- Export-first is a hard gate before the first deploy that can replace a copy.
- Migrations are left to the deploy's MIGRATE step, so the first central write is an announced one.

**Concerns**
- **MEDIUM: the export row does not name the iPhone.** The hosted app is installed there since Phase 14, and its copy is replaced the next time it opens. The panel at that width is unchecked (16-10's flagged assumption).
- **LOW:** the database id and AUD tag are not caught by the row check, so the "no account id recorded" prohibition relies on judgment.
- **LOW:** `d1 info DB` only resolves once the binding names a real id, which the plan notes.

**Suggestions**
- Write the export row as "each device, the iPhone included", and add one WebKit pass of the panel at 390 wide before the deploy.

**Risk:** LOW.

## 16-15

**Summary:** The closing plan is thorough and its row count checks out (seven check rows here plus the export row from 16-14 is eight). It has four gaps.

**Strengths**
- The check script follows `15-check.sh`'s step model.
- The LAN rows are ordered correctly: join first, then run ahead at the same origin.
- The LAN server is stopped by process id, and a paused session names it in the handoff.

**Concerns**
- **HIGH:** the `--ahead` server depends on finding A.
- **MEDIUM: the inside check is weaker than success criterion 4 asks.** The criterion asks for "scripted requests from outside and inside the login". `check-api-inside` is Mark opening one address by hand, which proves a signed-in request succeeds but not that a missing or old header is refused. The research's option (a), scripted requests from the signed-in browser session, is not planned.
- **MEDIUM:** the precondition on `PRODUCT.md` depends on an Impeccable step by another agent. It is tracked only in 16-01's summary.
- **LOW:** `check-worker-cpu` is a dashboard reading by hand, which is acceptable for a one-off measurement.

**Suggestions**
- Have the orchestrator run the inside check by script right after `DEPLOY PASS`, using the signed-in browser session, and record the status codes for no header, an old header and a valid one.
- Put the `PRODUCT.md` step on Mark's List as an orchestrator row when 16-01 finishes.

**Risk:** MEDIUM.

## 16-16

**Summary:** Small and correct. Both library pieces exist on approved boards and the code is where the plan says.

**Strengths**
- `ReadingLayout.jsx:21` always renders the date line, and the undated rule is recorded as approved (`018-control-library/README.md:99-105`), including which board cell is the target.
- `.visually-hidden` is at `app.css:42-45`, and `--gap-m` is 20px (`tokens.css:51`).
- The second phrase staying in the accessible name from 983 down matches `021-sync-in-the-bar/README.md:108`.

**Concerns**
- **LOW:** the README's screen reader line ("This device, 3 things to look at, 12 waiting") is not what the built markup will say. The plan flags this for Sid, which is the right handling.
- **LOW:** hiding the second phrase with a clip leaves "Update needed" visible only below 983. A sighted user on a narrow window loses the count. This is approved as drawn.

**Suggestions**
- None required.

**Risk:** LOW.

## 16-17

**Summary:** The remaining panel states are built to the board's words, and D-10 is handled honestly. It shares findings B and C and adds one latent gap.

**Strengths**
- The words come from the board, and D-10's Ready leaves out the promise the device cannot keep.
- The two-tab case and the stop-leaves-everything-unchanged case are both tested.

**Concerns**
- **HIGH:** the panel stands at `/privacy`, so the policy link is dead (finding B).
- **MEDIUM: a device that is too old and not yet joined is stuck.** It shows "Update needed" with no button when no new build is offered. It cannot read or Export its own copy, which STORE-04 promises. This cannot happen in Phase 16, because the data version stays at 1, but it will at the first shape change.
- **LOW:** the spoken line under D-10 is "Ready." alone. This is flagged as an interpretation of "no new words".

**Suggestions**
- Record the not-joined-and-behind case in the update-pattern note (16-13 Task 3) as a known limit to settle before the data version first rises.
- Add `/privacy` to the list of routes the panel does not replace.

**Risk:** MEDIUM.

## Requirement and success-criteria coverage

| Criterion | Covered by | Assessment |
|---|---|---|
| 1. D16 settled before the first record | 16-01, 16-14 | Covered; the register reads "Settled" before approval (16-01 concern) |
| 2. Getting your copy, replace, ready, routes open offline | 16-03, 16-09, 16-10, 16-13, 16-15 | Covered once finding B is fixed |
| 3. Seed once, three devices, no removal | 16-08 | Covered, with workerd tests and scans |
| 4. Refusal from outside and inside; second identity | 16-07, 16-08, 16-13, 16-15 | Outside is covered; the inside check is manual (16-15) |
| 5. Behind device refused, reads and exports; update pattern | 16-06, 16-11, 16-12, 16-13 | Covered once finding A is fixed |

## Overall risk: HIGH

- **The server and storage work is sound.** Plans 16-03 and 06 to 09 are accurate against the code and well tested.
- **The device-facing work needs four amendments before execution:**
  1. The dev entry must set `central_meta` (finding A).
  2. `/privacy` must be exempt from the panel (finding B).
  3. A local-serving rule or DEV bypass must be planned (finding C).
  4. 16-01's checkpoint must be reduced to the D16 look row.
- **Two smaller fixes:**
  1. An emergency deploy path during the freeze (finding D).
  2. The `--old-profile` walk must press Update (16-13).

## What I could not verify

- How an executor's worktree resolves `node_modules`, which decides whether the workerd project runs there (16-02, 16-06).
- Access behaviour in production: whether the assertion header reaches this Worker, and what a stranger's request to `/api/*` receives. The plans treat both as assumptions.
- Whether `wrangler d1 migrations apply --remote` runs without a prompt.


---

## OpenCode Review (opencode-neon)

# Cross-AI Plan Review — Phase 16: The central store and each device's first copy

Every claim below was checked against the live repository files (`product-requirements/`, `.planning/`, `.claude/CLAUDE.md`, `PRODUCT.md`, and `app/`). Each of the 17 plans has its own verbatim `##` section first, followed by a cross-plan dependency and risk summary.

---

## 16-01

### Summary
Well-scoped opening gate that writes D16 as settled in the decision register, routes D16 approval and the two one-way technical decisions (`decide-data-version-protocol`, `decide-central-schema`) to Mark's List before any central write exists, and removes the "provisional" persistence labels after approval. Most file references match the repo, with two missed prose lines and one plan-reference typo.

### Strengths
- Accurately targets every primary D16 site verified in the repo: `product-requirements/03-decision-register.md:22, 30, 104, 417, 429`, `.planning/PROJECT.md:86, 123, 131, 146`, and `.claude/CLAUDE.md:17`.
- Properly follows D14's revised-decision format (`product-requirements/03-decision-register.md:402–427`: `**Status:** Accepted as revised` + `**Supersedes:**`), and preserves the manual-edit rule for `.claude/CLAUDE.md` instead of running `generate-claude-md`.
- Correctly keeps `PRODUCT.md:13, 119` out of GSD executor edits and routes them to Impeccable `document` (Sid).
- Reuses `15-row-check.mjs` (`15-row-check.mjs:75–82`) so both `decide` rows are validated for unique option IDs, exactly one `(recommended)` option, and no secrets/emails/32-hex account IDs.

### Concerns
- **MEDIUM — Missed "open storage decision" line in `.planning/PROJECT.md:88`:** Task 3 rewords line 86 (`Storage/synchronization architecture... D16 keeps it open`), but line 88 (`QR-code identity/archive resolution... both depend on the open storage decision`) still calls storage open. (Line 125 also says "the provisional IndexedDB store" in the historical Phase 1 paragraph, which is defensible as history, whereas line 88 is an active Out of Scope justification.)
- **MEDIUM — Downstream plans hardcode `DATA_VERSION = 1` despite `decide-data-version-protocol` offering `file-number` (`9`):** Plan `16-01` Task 3 says if Mark picks `file-number`, `DATA_VERSION` equals `STORE_SCHEMA_VERSION` (`9`), and `16-06` notes it under Flagged assumptions. However, `16-06` Task 3's acceptance criterion (`grep -c 'DATA_VERSION = 1'`), `16-07` Task 1/3 tests (`dataVersion 1`), and `16-15` Task 3 (`record that it reads 1`) all hardcode `1`. If Mark picks `file-number`, multiple downstream acceptance gates will fail mechanically.
- **LOW — Wrong plan ID in concurrency statement:** `must_haves` says "plan `16-12` edits the Conventions section of `.claude/CLAUDE.md` in a later wave", whereas `16-13` Task 3 is the plan that edits `.claude/CLAUDE.md`.
- **LOW — `16-01` Task 3 acceptance criterion count check is fragile:** `grep -c 'Accepted as revised' product-requirements/03-decision-register.md` checks `-ge 5` (at HEAD there are 4: lines 8, 20, 404, plus D02's section). If the table row at line 22 uses `D16 — Settled` and the section uses `Accepted as revised`, the count is 5—this matches, though checking D16's own section specifically would be less brittle.

### Suggestions
- Add `.planning/PROJECT.md:88` to Task 3's sweep so no active Out of Scope bullet still calls D16 open.
- Fix the concurrency note to cite `16-13` instead of `16-12`.
- State explicitly in Task 3 (as you already do for `table-per-kind`) that choosing `file-number` requires updating the hardcoded `1` expectations in `16-06`, `16-07`, and `16-15`.

### Risk Assessment
**LOW** — Pure documentation and human-decision gate with clean mechanical checks (`16-row-check.mjs`).

---

## 16-02

### Summary
Solid supply-chain plan that pins `jose@6.2.18` and `@cloudflare/vitest-plugin@1.10.0` behind a blocking human-verify checkpoint, proves no existing lockfile entries drift, and tests `npm ci --ignore-scripts` in a scratch directory. However, the real install step for the main checkout drops `--ignore-scripts` and resolves against the live registry instead of the verified lockfile.

### Strengths
- Correctly pins exact versions (`6.2.18` and `1.10.0`) rather than days-old latest tags and checks `npm view ... scripts` and `peerDependencies` before writing `app/package.json` (`app/package.json:1–33` currently uses exact pins throughout).
- Lockfile drift check against `git show 38c7c158:app/package-lock.json` prevents silent transitive upgrades.
- Uses `--package-lock-only` in Task 2 so worktree execution does not mutate `node_modules`.

### Concerns
- **HIGH — Task 3 drops `--ignore-scripts` and bypasses the verified lockfile in the real checkout:** Task 2 mitigates threat `T-16-04` (install scripts) by running `npm ci --ignore-scripts` in a scratch folder, but Task 3 instructs Mark/the orchestrator to run `npm install --no-save jose@6.2.18 @cloudflare/vitest-plugin@1.10.0` in the main checkout *without* `--ignore-scripts`. Moreover, because Task 3 runs before the plan branch merges into `main`, `npm install --no-save` resolves transitive dependencies fresh against npm instead of using Task 2's verified `package-lock.json`, and can silently rewrite or prune existing `node_modules` entries.
- **LOW — `vitest` / `wrangler` peer check wording:** `npm view @cloudflare/vitest-plugin@1.10.0 peerDependencies` may list only `vitest` (not `wrangler`, since `miniflare` is a direct dependency). Ensure Task 2's stop condition does not falsely halt if `wrangler` is absent from `peerDependencies`.

### Suggestions
- Add `--ignore-scripts --no-audit --no-fund` to Task 3's command, or better: merge Plan `16-02` onto `main` first and run `cd app && npm ci --ignore-scripts` in the main checkout so `node_modules` matches the exact lockfile verified in Task 2.
- Check `dependencies` / `peerDependencies` accurately so the stop condition only trips on an actual conflict with `vitest@5.0.0` or `wrangler@4.169.0`.

### Risk Assessment
**MEDIUM** — Small scope, but the real-checkout install command weakens the exact supply-chain control (`T-16-04`) the plan is built to enforce.

---

## 16-03

### Summary
Strong local-storage plan covering `DB_VERSION = 11` (`syncMeta`, `syncState`), single-transaction `applyFirstCopy`, pure domain modules for draft survival and waiting count, and a thorough old-shape upgrade test (`db-upgrade-11.test.js`). Two subtle edge cases need tightening: orphan `amend`/`edit` drafts on seed versions and a missing write-notification seam that Plan `16-11` relies on.

### Strengths
- Preserves the bounded reset invariant in `app/src/store/db.js:36–42` (`if (oldVersion > 0 && oldVersion < 10)`) untouched, and keeps all `.clear()` calls out of `db.js` (inside `repository.js` only, matching the ratchet in `app/src/store/db.test.js`).
- Follows `importAll`'s proven transaction error handling (`app/src/store/repository.js:387–429`: synchronous request queuing, manual `tx.abort()`, quieting rejected promises).
- Two-tab `applyFirstCopy` concurrency actually works as claimed: overlapping IndexedDB `readwrite` transactions on `syncState` serialize, so the second transaction's `syncState.get('device')` sees the first transaction's commit and returns `{ applied: false }`.
- Correctly identifies the two existing tests that break on purpose (`app/tests/db-upgrade-10.test.js:118` pinning `expect(DB_VERSION).toBe(10)` and `app/src/store/db.test.js:36` `ALL_STORES`).

### Concerns
- **HIGH — No repository change-notification hook for `waitingCount()` (breaks Plan `16-11`):** Plan `16-11` Task 1 expects `DeviceState` to refresh `repository.waitingCount()` "when the store revision changes", but `Shell.jsx:255, 576`'s `storeRevision` ONLY increments on Import—never on `CreationPage.jsx:780` (`createRecipeWithVersion`), `useVersionPen.js:215, 257` (`createVersion`, `saveVersion`), `useBatchRecording.js:451, 480` (`saveBatch`), or `RecipePage.jsx:436` (`saveRecipe`). `repository.js` is the single seam every write passes through (`repository.js:64–68`), so a write-listener hook belongs in `16-03`.
- **MEDIUM — `firstCopyDrafts.js` keeps orphaned `amend` drafts and malformed `edit` drafts on seed versions:** Task 2 says "A kept pen or edit draft is not checked further here", only checking `copyVersionIds.has(draft.versionId)`.
  - If the device had an `amend` draft for a *device-local batch* of a *seed version* (e.g., `olive-oil-ice-cream-v1`), `applyFirstCopy` deletes that batch, yet keeps the `amend` draft because `olive-oil-ice-cream-v1` is in `copyVersionIds`. `draftMatchesVersion` (`app/src/domain/draft.js:334–335`) requires `batches.find(b => b.id === record.amendingBatchId)`!
  - If an `edit` draft exists on a version that now has a batch in the central copy, `Shell.jsx:314, 490` reads `listDrafts().filter(draftMatchesEdit)` on boot and blocks Import until the user navigates to that route.
- **MEDIUM — `waitingCount()` behaviour before joining is unspecified:** On an unjoined device (`syncMeta` empty, `seedIfEmpty` having written 39 local records), `countWaiting` sees 39 records with no base and returns `39`. `waitingCount()` should check `syncState` (or return `0` when unjoined) so no caller can display a bogus count.
- **LOW — Inverted module name in prohibition:** `prohibitions` states "No module but `repository.js` imports `idb`". In the actual codebase (`app/src/store/db.js:1, 86`; `app/src/store/repository.js:1`; `.claude/CLAUDE.md:43`), **`db.js`** is the sole module that imports `idb`, not `repository.js`.

### Suggestions
- Add a minimal `onRecordsChanged(listener)` (or `subscribe(listener)`) method to `createRepository()` in `app/src/store/repository.js`, invoked after `saveRecipe`, `saveVersion`, `createVersion`, `createRecipeWithVersion`, `saveBatch`, `importAll`, and `applyFirstCopy` commit, so Plan `16-11` can react to every local Save without modifying four UI hooks.
- Pass the copy's `batches` (or `copyBatchIds`) into `draftsKeptAtFirstCopy` so `amend` drafts whose `amendingBatchId` is not in the central copy are removed during `applyFirstCopy`, and validate `edit` drafts with `draftMatchesEdit`.
- Make `waitingCount()` return `0` when `syncState` (`'device'`) is absent.
- Fix the prohibition wording from `repository.js` to `db.js`.

### Risk Assessment
**MEDIUM** — Core IndexedDB mechanics are sound, but omitting the write-notification seam causes a downstream functional failure in `16-11`.

---

## 16-04

### Summary
Builds the library `BarList` component (decision 45, D-09) and its `/components` specimens held to `round-4-bar-list.html`. Checking against `tabindex-scan.test.js` and `Shell.jsx` exposes two concrete integration bugs that will break Task 1's own verify and Plan `16-12`.

### Strengths
- Markup and CSS match `.planning/sketches/018-control-library/round-4-bar-list.html:1296–1305, 1363–1375` closely (every selector contains `.sc-`, hover inside `@media (hover: hover)`, `z-index: var(--app-z-import-errors)`, no bare lengths/colours—passes `app/src/ui/library/library-source.test.js:68–118`).
- Correctly anticipates WebKit's `focusout` with `relatedTarget === null` on button tap, using `document` `pointerdown` for outside taps.
- Controlled `open`/`onOpenChange` API keeps open-state coordination cleanly in `Shell.jsx`.

### Concerns
- **HIGH — `tabindex-scan.test.js` WILL FAIL in Task 1 unless `BarList.jsx` is added to `SHARED_CONTROL_FILES`:** Task 1 renders a raw `<button type="button" className="sc-ring sc-baritem" tabIndex={0}>` inside `app/src/ui/library/BarList.jsx` for `onPress` rows (matching `round-4-bar-list.html:1374–1375`). In `app/src/ui/tabindex-scan.test.js:38–45, 191–194`, `rawControlsOutsideShared` fails ANY `<button>` outside `SHARED_CONTROL_FILES` (`ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx`, `ui/library/Button.jsx`, `ui/library/BarButton.jsx`)—even inside `ui/library/` and even with `tabIndex={0}`! `app/src/ui/tabindex-scan.test.js` is NOT in Plan `16-04`'s `files_modified`, so Task 1's acceptance criterion (`npx vitest run src/ui/tabindex-scan.test.js`) will fail red.
- **HIGH — `BarList` does not accept/forward `ref` to its Tools `BarButton` (breaks Plan `16-12`):** Plan `16-12` requires that closing the Import error panel returns focus to Tools (`Shell.jsx:391` currently focuses `importRef.current`, which does not exist between 724 and 1099). Plan `16-04` Task 1 defines `BarList({ icon, label, rows, open, onOpenChange, className, style, ...rest })` without a `ref` prop forwarded to the inner `<BarButton>` (unlike `BarButton.jsx:28` which explicitly accepts `ref`).
- **MEDIUM — Escape key propagation to `RecipePage` pens:** Task 2 says "Escape with focus on Tools or a row: `onOpenChange(false)` and focus on Tools". If `BarList` handles Escape in the bubble phase without `event.stopPropagation()`, pressing Escape while a pen is open on `RecipePage` could also trigger the pen's document Escape handler (compare `Shell.jsx:356, 403` which explicitly calls `event.stopPropagation()`).

### Suggestions
- Add `app/src/ui/tabindex-scan.test.js` to `files_modified` and append `'ui/library/BarList.jsx'` to `SHARED_CONTROL_FILES` (line 45) with a comment citing decision 45, matching Phase 15's addition of `BarButton.jsx`.
- Accept `ref` in `BarList` and attach it (merging with an internal button ref) to the Tools `<BarButton>` so `Shell.jsx` can focus Tools from `closeImportErrors`.
- Call `event.stopPropagation()` on Escape inside `BarList` when it handles the close, and add a `BarList.test.jsx` case asserting Escape does not reach a document bubble listener (following `pieces.test.jsx:62–69`).

### Risk Assessment
**MEDIUM** — Two clear, fixable wiring omissions (`SHARED_CONTROL_FILES` and `ref`) that would otherwise block Task 1 and Plan `16-12`.

---

## 16-05

### Summary
Well-engineered upgrade to the gated deploy pipeline (`deploy.mjs`, `deploy-checks.mjs`) and a clean allow-listed Keychain wrapper (`cf.mjs`). Adding a real `wrangler deploy --dry-run` (`BUNDLE`) step *before* Keychain reads and remote D1 migrations directly prevents the worst-case failure mode (migrating production D1 under a Worker that fails to bundle). Only minor hardening items stand out.

### Strengths
- Staging by `git ls-tree` via pure `stagedWorkerFiles` prevents Pitfall 1 (forgetting to stage new Worker modules or migrations) and guarantees `app/worker-dev/` is excluded by construction.
- Placing `BUNDLE` (`wrangler deploy --dry-run`) before `SECRETS`, `ALTERNATES`, `MIGRATE`, and `DEPLOY`, backed by a real (non-faked) `deploy-bundle.test.mjs`, is a strong safeguard against `T-16-33`.
- Skipping symlinks and `.wrangler` in `realStage.list` ensures `DIGEST` and `RECHECK` (`app/scripts/deploy.mjs:264, 345`) stay deterministic even when `wrangler versions list --json` (`deploy.mjs:308`) runs between them.
- `probe` (`app/scripts/deploy.mjs:92–108`) sends `accept: 'text/html'` with `redirect: 'manual'`, so adding `/api/state` and `/api/copy?after=0&limit=1` as `kind: 'main'` targets cleanly verifies Cloudflare Access intercepts them before the Worker.

### Concerns
- **MEDIUM — `cf.mjs` SQL allow-list allows mutating `PRAGMA` statements and comment smuggling:** Task 3 allows `PRAGMA` statements alongside `SELECT`. In SQLite, `PRAGMA writable_schema = ON` or `PRAGMA foreign_keys = OFF` mutates database/connection state. Additionally, naive keyword/semicolon checks can be bypassed by SQL comments (`--`, `/* */`) or string literals. Since Plans `16-14` and `16-15` only run `SELECT` queries, restricting `d1 execute` to single `SELECT` statements (after stripping comments, rejecting `;` and write keywords) or allowing only read-only `PRAGMA table_list` / `PRAGMA table_info(...)` without `=` is safer for `T-16-09`.
- **MEDIUM — `bundle/` dry-run output remains inside `stageDir` during `DIGEST` and `DEPLOY`:** Task 1 passes `--outdir <stage>/bundle`. While `assets.directory` is `./dist` (so `bundle/` won't upload as static assets), hashing `bundle/index.js` inside `stageDigest` mixes a throwaway dry-run artifact into the deployment digest. Writing `--outdir` to a sibling temp directory (or removing `bundle/` immediately after `BUNDLE PASS`) keeps `stageDir` clean.
- **LOW — `wrangler d1 migrations apply DB --remote` interactive prompt risk (A10):** `deploy.mjs:49–52`'s `realSpawn` uses `stdio: 'inherit'` (inheriting the terminal TTY!), whereas `16-RESEARCH.md` Pattern 7 noted `d.exec` (piped) ran non-interactively locally. If Claude runs `npm --prefix app run deploy` in a pseudo-TTY with `stdio: 'inherit'`, `wrangler d1 migrations apply --remote` may prompt `About to apply N migration(s)... Ok to proceed?` and hang unless `stdin` is `'ignore'` (or piped) or `--yes` is supported/checked.

### Suggestions
- In `deploy.mjs` `MIGRATE`, pass `stdio: ['ignore', 'inherit', 'inherit']` (or verify `wrangler d1 migrations apply --help` for non-interactive behaviour under `wrangler@4.169.0`) so a TTY cannot trigger an interactive confirmation hang.
- Output `BUNDLE`'s `--outdir` to a separate temp directory cleaned up in `finally` (or delete `<stage>/bundle` before `DIGEST`).
- Tighten `cf.mjs`'s `checkCommand` to reject `=` in any `PRAGMA` (or drop `PRAGMA` if unneeded) and reject `--` / `/*` comments and `;`.

### Risk Assessment
**LOW** — Well-tested deploy gates with strong real-wrangler verification; the `MIGRATE` stdin handling is the main operational edge to tighten.

---

## 16-06

### Summary
Sets up the two-project Vitest architecture (`app` + `worker` via `@cloudflare/vitest-plugin`), migration `0001_central.sql`, placeholder D1/Access config in `wrangler.jsonc`, and the parity-tested `DATA_VERSION` constant. Contains a clear intra-plan task ordering bug where Task 1's verify runs `worker/test-setup.js` before Task 2 creates `d1_databases` in `wrangler.jsonc`.

### Strengths
- Preserves the exact `app` project test count before and after splitting `app/vitest.config.js` into `projects`, guaranteeing no existing jsdom docblock or Node test is silently dropped.
- Clean D1 schema (`central_meta`, `makers`, `records` with `WITHOUT ROWID`, `CHECK (tbl IN ('recipes', 'versions', 'batches'))`, and `(maker_id, seq)` index).
- Shape pin in `dataVersion.test.js` matches the actual constants verified in source: `STORE_SCHEMA_VERSION = 9` (`app/src/store/transfer.js:63`), `VERSION_SCHEMA_VERSION = 6` (`app/src/data/olive-oil.js:14`), and `BATCH_SCHEMA_VERSION = 4` (`app/src/domain/batch.js:21`).
- Deliberately updates `app/tests/hosting-repo.test.js:25–46` (`EXPECTED_CONFIG`) while keeping strict key pinning and adding a 64-hex / team-domain value check for `vars`.

### Concerns
- **HIGH — Task 1's verify will fail before Task 2 runs:** Task 1 creates `worker/test-setup.js` calling `await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)` and configures `vitest.config.js` with `readD1Migrations('./worker/migrations')`, then runs `npx vitest run --project worker`. However, **`d1_databases` (which creates `env.DB`) is not added to `app/wrangler.jsonc` until Task 2**, and `worker/migrations/` does not exist until Task 2! Thus `env.DB` is `undefined` in Task 1 and `applyD1Migrations` throws.
- **MEDIUM — `worker/index.workers.test.js` depends on `./dist` existing if it calls `GET /` against real `ASSETS`:** `app/wrangler.jsonc:9` points `assets.directory` at `./dist`. On a fresh worktree or clean checkout, `app/dist` does not exist, so `exports.default.fetch(new Request('https://x.test/'))` will get a 404 from `ASSETS` unless the test injects a fake `ASSETS` binding (calling `worker.fetch(req, fakeEnv)`) rather than relying on `env.ASSETS`.
- **MEDIUM — `DATA_VERSION = 1` hardcoded in Task 3 acceptance criteria:** As noted in `16-01`, if Mark selects `file-number` (`9`), Task 3's `grep -c 'DATA_VERSION = 1'` and shape pin `{ 1, 9, 6, 4 }` will contradict `16-RECORD.md`.

### Suggestions
- Guard `worker/test-setup.js` with `if (env.DB && env.TEST_MIGRATIONS?.length) await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);` in Task 1 (or move the `d1_databases` binding and `0001_central.sql` into Task 1 so the tracer bullet actually exercises D1 end to end).
- In `worker/index.workers.test.js`, explicitly verify `worker.fetch` with a fake `ASSETS` binding so `npm test` never depends on a pre-existing `app/dist`.

### Risk Assessment
**MEDIUM** — Straightforward once Task 1's `env.DB` / `migrations/` ordering is fixed.

---

## 16-07

### Summary
Builds the Worker's fail-closed authentication and request pipeline (`auth.js`, `api.js`, `/api` branch in `index.js`) with thorough JWT refusal tests, real `jose` bundling verification, and Phase 15 walk compatibility. Two concrete flaws stand out: a stale-Worker version-check ordering bug (426 before 503), and a `/api` prefix trap against `/apis`.

### Strengths
- Verifies `Cf-Access-Jwt-Assertion` exclusively with `jose` (`RS256`, `issuer`, `audience`, `exp`, `iat`, non-empty lowercased `email`), ignoring `CF_Authorization` cookies and refusing service tokens with no `email` (14 isolated unit tests in `auth.test.js`).
- Enforces `403` before any routing, header, or D1 query so unauthenticated callers learn nothing about API paths or state.
- Extends `deploy-bundle.test.mjs` to assert `jwtVerify` lands in the real `wrangler deploy --dry-run` bundle and updates `15-offline-walk.mjs`'s `startServer` (`15-offline-walk.mjs:136–143`) with a `node_modules` symlink so `wrangler dev` resolves `jose`.
- Enforces `Cache-Control: no-store`, no CORS headers, no `Set-Cookie`, and no `console.*` calls in Worker code.

### Concerns
- **HIGH — `api.workers.test.js` asserts `seq: 0, total: 0` on `GET /api/state`, which Plan `16-08` will immediately break:** Task 1 writes `api.workers.test.js` asserting that a new maker's `GET /api/state` returns `{ dataVersion: 1, seq: 0, total: 0 }`. In the next wave, Plan `16-08` inserts `ensureSeeded` before every route—so a new maker's `GET /api/state` will return `seq: 39, total: 39`—yet `app/worker/api.workers.test.js` is NOT in `16-08`'s `files_modified`!
- **MEDIUM — Pipeline checks `426` against `options.dataVersion` BEFORE checking `503` against `central_meta.data_version`:** During a shape-changing deploy (STORE-06: `MIGRATE` runs before `DEPLOY`), `central_meta.data_version` in D1 is already `2` while the old Worker (`options.dataVersion === 1`) is still serving. With the planned order (426 then 405 then 503), a client at version `2` (or a write request) receives `426 { error: "update", dataVersion: 1 }` instead of `503 { error: "updating" }`. Checking `central_meta.data_version === options.dataVersion` (503) *before* comparing the client's header (426) ensures a stale Worker always answers `503 updating` to every verified request.
- **MEDIUM — `startsWith('/api')` trap against `/apis`:** Task 1's acceptance criterion checks `grep -c "startsWith('/api" app/worker/index.js`. Note that `app/worker/index.test.js:104–106` explicitly pins `GET /apis` (a recipe-shaped name) to return `200` (the app page). The branch in `index.js` MUST be `pathname === '/api' || pathname.startsWith('/api/')`—never `pathname.startsWith('/api')`.
- **LOW — `index.test.js:97–102` must be updated for `/api/x` and `/api`:** At HEAD (`app/worker/index.test.js:98`), `it.each(['/cdn-cgi/access/authorized', '/cdn-cgi/x', '/api/x', '/api'])` asserts `404` for all four. Task 3 should explicitly split `/api/x` and `/api` (now `403` JSON) from `/cdn-cgi/*` (still `404`) rather than only "adding" a test.

### Suggestions
- Reorder the post-auth pipeline to: (1) `verifyAccess` → 403; (2) header format check → 400; (3) `central_meta.data_version !== options.dataVersion` → 503; (4) `headerVersion !== options.dataVersion` → 426; (5) `method !== 'GET'` → 405; (6) route dispatch → 404.
- Make the `index.js` check explicitly `pathname === '/api' || pathname.startsWith('/api/')` and keep the `/apis` test passing.
- Either parameterize `api.workers.test.js` or list `app/worker/api.workers.test.js` in Plan `16-08`'s `files_modified` so the `seq: 0, total: 0` → `seq: 39, total: 39` transition is explicit.

### Risk Assessment
**MEDIUM** — Core JWT security is strong; the 503-vs-426 ordering and `16-07`→`16-08` test handoff are easy to fix before execution.

---

## 16-08

### Summary
Implements the build-time seed generator, guarded per-maker seeding (`D-01`, `D-02`), paged `GET /api/copy`, two-maker isolation (`SIGN-03`), SQL/delete scans (`STORE-03`), and Worker verification against `API_CONTRACT`. One clear SQL/data-shape mismatch exists between Task 1 (`SEED_RECORDS` without `addedIn`) and Task 2 ("with the next seq" on `rev 2`).

### Strengths
- Pre-serializing the 39 seed records as JSON strings at build time (`seed.generated.js`) avoids per-request parsing/stringifying under the 10 ms free-tier CPU budget and guarantees deterministic IDs (verified by `seed-source.test.js` byte-for-byte regeneration + `seed-ledger.json`).
- Guarded seed read-first (`if (maker.seed_rev >= rev) return`) plus `db.batch()` with `WHERE m.maker_id = ? AND ? > m.seed_rev ... ON CONFLICT (maker_id, tbl, id) DO NOTHING` cleanly handles three concurrent first requests without duplicating rows or overwriting edited records.
- Mechanical scans in `central-scan.test.js` (no `DELETE`/`DROP`/`TRUNCATE`/`REPLACE`, every `records` SQL literal names `maker_id`, no `jose`/worker imports in `src/`) with planted-breach tests enforce `STORE-03` and `SIGN-03`.
- Holding the real Worker to `tests/api-contract.js` closes drift between the fake central used in browser/node tests and the real Worker.

### Concerns
- **HIGH — Missing `addedIn` on `SEED_RECORDS` breaks Task 2's `rev 2` "with the next seq" behaviour:** Task 1 defines `SEED_RECORDS` as `{ tbl, id, body }` (omitting `addedIn`, which `16-RESEARCH.md:371` included) and writes `seq` as `m.seq + (index + 1)`. When Task 2 runs a `rev 2` seed containing 39 existing records plus 1 new record (40 items) against a maker already at `seed_rev = 1, seq = 39`, the 39 old rows hit `ON CONFLICT DO NOTHING` and the 1 new record gets `seq = 39 + 40 = 79` (and `makers.seq` jumps to `79`), NOT `seq = 40` ("with the next seq").
- **HIGH — Plan `16-08` breaks `app/worker/api.workers.test.js` from Plan `16-07` without listing it in `files_modified`:** As traced under `16-07`, calling `ensureSeeded` before every route changes a new maker's `GET /api/state` from `{ seq: 0, total: 0 }` to `{ seq: 39, total: 39 }`.
- **LOW — Misstated D1 query-limit assumption:** Flagged assumptions says "39 seed records fit the free plan's 50 queries per invocation... a later seed above about 45 records needs chunking." Per Cloudflare D1 limits (cited in `16-RESEARCH.md:169`), one `db.batch()` counts as **1 query**, not 39—though per-batch size/CPU limits still make noting growth sensible.
- **LOW — `GET /api/copy` response format for `body`:** Task 1 says "body as stored" (a JSON string in D1), and Plan `16-09` Task 1 says "parse each body" (`JSON.parse`). Make sure `API_CONTRACT` in `16-09` explicitly specifies `body` as a JSON string (not a parsed object) so both sides agree on type as well as key names.

### Suggestions
- Include `addedIn` on every entry in `SEED_RECORDS` (`{ tbl, id, addedIn, body }`), filter `const fresh = records.filter((r) => r.addedIn > maker.seed_rev && r.addedIn <= rev)` before building the batch, and bind `r.addedIn` to `WHERE m.maker_id = ? AND ? > m.seed_rev`. Then `rev 2` sends only 1 insert and assigns `seq = 40`.
- Add `app/worker/api.workers.test.js` to `files_modified` and update its `GET /api/state` expectation to `seq: 39, total: 39`.
- Assert `typeof record.body === 'string'` in `API_CONTRACT` tests.

### Risk Assessment
**MEDIUM** — Both high items are localized and trivial to fix before implementation.

---

## 16-09

### Summary
Clean, React-free client and orchestration layer (`client.js`, `firstCopy.js`) plus the shared wire contract (`api-contract.js`), protocol-true fake (`fake-central.js`), and rewritten `POLICY-02` network gate. Checking `transfer.js` reveals that `validateStoreFile` alone skips three integrity checks that `importStore` runs, and paging needs a non-advancing cursor guard.

### Strengths
- Confining `fetch(` to a single module (`src/central/client.js`) with literal `/api/` paths and four planted-breach tests in `app/tests/hosting-repo.test.js` preserves `POLICY-02` cleanly.
- Correctly uses `redirect: 'manual'`, `credentials: 'same-origin'`, and `cache: 'no-store'`, classifying `opaqueredirect` as `signedOut` (matching Phase 15's iPad Safari finding) and non-JSON 200 (e.g. SPA fallback HTML) as `failed`.
- `API_CONTRACT` shared across `16-09` (fake) and `16-08` (Worker) keeps rung 2 and rung 3 tests aligned.
- All-or-nothing snapshot testing across all six stores (`recipes`, `versions`, `batches`, `drafts`, `syncMeta`, `syncState`) proves nothing is half-written on failure.

### Concerns
- **MEDIUM — `validateStoreFile` alone does not check Sheet-code uniqueness, catalog conflicts, or referential integrity:** In `app/src/store/transfer.js:672–675, 686–735`, `validateStoreFile` explicitly states it checks per-record shapes only and leaves `sheetCodeProblems`, `catalogConflicts`, and `recipeId`/`parentId`/`batch.versionId` resolution to `importStore` / `repository.importAll` (`repository.js:407–414`). A corrupted central copy with duplicate Sheet codes or a batch pointing at a nonexistent version would pass `validateStoreFile` and replace the device's store.
- **MEDIUM — Unbounded paging loop if a server returns `next: true` without advancing `cursor`:** `runFirstCopy` pages "from `after` 0 until `next` is false". If a malformed response returns `next: true` with `cursor <= after` or `records.length === 0`, the loop runs forever.
- **MEDIUM — Record envelope vs body validation:** `runFirstCopy` parses each `row.body` (`JSON.parse`), which can throw on corrupted JSON, or produce a record whose `parsed.id !== row.id`, or a row with an unknown `tbl` or duplicate `tbl:id`. These should cleanly produce `{ end: 'stopped', kind: 'failed' }` with zero store mutations.
- **MEDIUM — 10-second `serviceWorkerReady` wait slows down `serviceWorkers: 'block'` runs (affects `13-board-check.mjs` in Plan `16-10`):** When Playwright blocks service workers (`13-board-check.mjs:332`), `navigator.serviceWorker` may still exist while `navigator.serviceWorker.ready` never resolves. Waiting 10 seconds before returning `{ end: 'ready', offline: false }` adds 10 seconds per context to every board check unless `runFirstCopy` checks `navigator.serviceWorker.getRegistration()` (if no registration exists after a short grace or `registerSW` failed/blocked, resolve `offline: false` sooner) or exposes an injectable timeout.

### Suggestions
- Run `sheetCodeProblems([], versions)` and `catalogConflicts({ scales, problems, versions })` alongside `validateStoreFile`, and verify every `version.recipeId` is in `recipes` and every `batch.versionId` is in `versions` before calling `applyFirstCopy`.
- Guard the paging loop: require `records.length > 0` and `Number.isInteger(cursor) && cursor > after` whenever `next === true`, else fail cleanly.
- Catch `JSON.parse` errors and reject unknown `tbl`, `parsed.id !== row.id`, or duplicate `tbl:id` keys, with dedicated unit tests in `firstCopy.test.js`.
- Check `getRegistration()` or keep the SW wait short when no installing/waiting/active worker is registered (and keep `timeoutMs` injectable).

### Risk Assessment
**LOW-MEDIUM** — Solid design; adding the paging and cross-record validation guards makes `T-16-20` airtight.

---

## 16-10

### Summary
Wires the `FirstCopyPanel` into `main.jsx` and `Shell.jsx`, creates the local `worker-dev/` entry, and updates the Phase 13 board check and Phase 15 walks to join first. Source verification against `Shell.jsx` and `getting-your-copy.html` uncovers **two HIGH-severity UI bugs**: clicking the Places button during first copy crashes `Shell.jsx:363`, and blocking `/privacy` breaks the panel's own "Privacy and network policy" link.

### Strengths
- Keeps `worker-dev/` cleanly outside `app/worker/` so `deploy.mjs` cannot stage it, and restricts it to `localhost`, `127.0.0.1`, and private IPv4 ranges while exercising the production `handleApi` and `jose` `jwtVerify`.
- Putting the panel and the Phase 13/15 tool updates in the same plan avoids breaking CI/check scripts between waves.
- Guards `runFirstCopy` against React 19 `<StrictMode>`'s double effect in development (`main.jsx:63`).

### Concerns
- **HIGH — Keeping the Places button while omitting `<nav id="places" ref={navRef}>` crashes `Shell.jsx:363`:** Task 1 says "the header keeps the lead (the Places button where flyout is true, the wordmark)... leaves out every other tool and the nav rail and bottom tabs". In `app/src/ui/Shell.jsx:595–606`, the Places button has `aria-controls="places"` and `onClick={() => setPlacesOpen(true)}`. If `<nav id="places" ref={navRef}>` is omitted:
  1. Clicking Places sets `open = true`, renders `.shell__scrim` (`Shell.jsx:703`), and sets `<main inert={true}>` (`Shell.jsx:704`) with NO nav panel on screen.
  2. Pressing `Tab` while `open` is true crashes immediately at `Shell.jsx:363`: `...navRef.current.querySelectorAll('a[href]')` (`navRef.current` is `null`).
  3. Leaving `aria-controls="places"` with no `#places` element is invalid ARIA.
- **HIGH — Blocking `/privacy` breaks the panel's own "Privacy and network policy" link:** Verified in `.planning/sketches/021-sync-in-the-bar/getting-your-copy.html:1303`: both Working and Stopped render `<a href="/privacy">Privacy and network policy</a>`. If `Shell.jsx` replaces `<Outlet />` with `<FirstCopyPanel />` on *every* address (including `/privacy`), clicking that link navigates to `/privacy` and immediately renders `FirstCopyPanel` again—making the policy unreachable during first sign-in (`POLICY-01`).
- **MEDIUM — `Shell.jsx`'s `readCreationState()` holds stale draft state across `applyFirstCopy`:** `Shell.jsx:323–334` reads `listDrafts()` on mount (before `applyFirstCopy` finishes) and caches `creationStateRef` / `editNameRef`. If `applyFirstCopy` deletes an orphaned `edit` draft, pressing `Start` mounts `<Outlet />` without changing `pathname`, leaving `editNameRef.current` stale and wrongly blocking Import on the opening route.
- **MEDIUM — `npm --prefix app run dev` (`vite dev`) breaks permanently:** `16-RESEARCH.md` Pitfall 4 warned that `vite dev` serves `index.html` for `/api/copy`, causing `FirstCopyPanel` to end in "Couldn't finish", and recommended an `import.meta.env.DEV` bypass (allowed by `hosting-repo.test.js:58`). Plan `16-10` omitted any `vite dev` story.
- **MEDIUM — Uncontrolled-tab subtlety in `15-offline-walk.mjs:358–368` (`--update`) and missing `--pens` verify:** Context `four` tab `u` in `15-offline-walk.mjs` MUST stay uncontrolled (`navigator.serviceWorker.controller === null`), so `joinDevice` must not reload the page (`Start` uses in-app navigation, which preserves that—must be kept explicit). Also, Task 2's verify runs plain and `--update` but omits `--pens`, which also creates six fresh contexts (`15-check.sh:89`).

### Suggestions
- Decide and wire the Places button during `!joined`: either keep `<nav id="places">` mounted when `flyout` is true (if the board intends Places to stay functional—though every place stays gated on the panel) OR omit the Places button / disable `open` cleanly while `!joined` (note: check `getting-your-copy.html:1303`—it draws Places at 1366 because `1366 < 1590`, so keeping Places rendered with a guard or keeping `<nav id="places">` mounted avoids both a board diff and the `navRef.current` crash).
- Allow `/privacy` to render `<Outlet />` (`PrivacyPage`) even while `!joined` (keeping the reduced bar so no tools appear, and keeping `FirstCopyPanel`'s run alive or paused cleanly while reading `/privacy`, with Back returning to the panel). Update `16-17` Task 2's test accordingly.
- Re-run `readCreationState()` in `Shell.jsx` when `joined` transitions from `false` to `true`.
- Re-add the `16-RESEARCH.md` Pitfall 4 `vite dev` handling (either a `vite.config.js` `/api` proxy or `import.meta.env.DEV` fallback when no Worker answers).
- Also run `15-offline-walk.mjs --pens` in Task 2's verify (or confirm `setupPen` joins each context).

### Risk Assessment
**HIGH** — Two real runtime/UX defects (`navRef.current` null crash and unreachable `/privacy` link) verified directly against `Shell.jsx` and `getting-your-copy.html`.

---

## 16-11

### Summary
Implements the open-time `GET /api/state` check, the "Update needed" status item in the bar (with `· N waiting`), and the `/this-device` page held to `update-needed.html`. Checking `Shell.jsx` and all UI save hooks reveals a **HIGH-severity wiring defect**: `storeRevision` never changes on a normal Save, so the waiting count will never update after saving a version, recipe, or batch.

### Strengths
- Reuses `BarStatusItem`, `ReadingLayout` (undated), and `StateBlock` strictly from `app/src/ui/library/` (`COMP-01`).
- Explicitly tests `STORE-04`'s requirement that a behind device can still Export (`sprinkles-store.json`) with zero non-GET requests to `/api`.
- Exercises the real behind flow end to end in `16-behind-conform.mjs` by restarting `worker-dev` with `DEV_DATA_VERSION=2` on the same port.

### Concerns
- **HIGH — `storeRevision` ONLY increments on Import, NEVER on Save (`Shell.jsx:255, 576`):** Task 1 says `DeviceState` holds "the waiting count read from `repository.waitingCount()` (refreshed when the store revision changes)." Grepping `setStoreRevision` across `app/src/` confirms it is called **in exactly one place**: `Shell.jsx:576` (`handleImportChange`). None of the four save paths—`CreationPage.jsx:780` (`createRecipeWithVersion`), `useVersionPen.js:215, 257` (`createVersion`, `saveVersion`), `useBatchRecording.js:451, 480` (`saveBatch`), or `RecipePage.jsx:436` (`saveRecipe`)—updates `storeRevision`! Consequently, Task 2's test ("after a version is saved through the repository, it reads 'Update needed · 1 waiting'"), Task 3 (`16-behind-conform.mjs`), and Plan `16-15`'s `check-update-needed-lan` will all **fail** unless `DeviceState` subscribes to a write hook on `repository` (recommended in Plan `16-03`).
- **MEDIUM — `Shell.jsx:590` polite live region conflicts between `"Update ready."` and `"Update needed."`:** `app/src/ui/Shell.jsx:590–592` renders a single `<p className="visually-hidden" role="status" aria-live="polite">{showUpdate && !busy && !refused ? 'Update ready.' : ''}</p>`, and `15-offline-walk.mjs:328` queries `.shell > p.visually-hidden[role="status"]`. When a behind device ALSO has a new build offered (`showUpdate === true` and `behind === true`), Plan `16-11` does not specify whether `"Update needed."` uses a second status region or shares the same one (and what happens when both are true at once). Also, below 724 the bar hides `.shell__tools`, so `"Update needed."` should follow `showUpdate`'s `!below724` rule.
- **MEDIUM — `ThisDevicePage` Update button lacks `busy` state and `flush-failed` error handling:** `Shell.jsx:468–471` sets `busy` (`Updating`) and calls `refuseImport(UPDATE_REFUSED_STATUS)` if `take()` returns `'flush-failed'`. Plan `16-11` Task 1 passes `take` directly to the StateBlock button without `busy` or `flush-failed` handling, so a failed draft flush on `/this-device` would silently fail.
- **LOW — `15-offline-walk.mjs`'s `waitForUpdate` assumes Update is `tools.children[0]` (`15-offline-walk.mjs:324`):** Safe for the Phase 15 walk (where `behind` is false), but `16-behind-conform.mjs` must not assert `waitForUpdate().first === true` because the status item is now `tools.children[0]` and Update is `tools.children[1]`.

### Suggestions
- Subscribe `DeviceState` to the new `repository.onRecordsChanged` hook (from `16-03`) so any recipe, version, batch, or import write refreshes `repository.waitingCount()` automatically.
- Add a dedicated second polite live region (e.g. inside `Shell.jsx` after the Update region, or with an explicit data attribute) so `"Update ready."` (checked by `15-offline-walk.mjs:328`) and `"Update needed."` / first-copy announcements never clobber each other; suppress bar announcements below 724.
- Wire `ThisDevicePage`'s Update button through the same `busy` / `pressUpdate` (`flush-failed` → `PageNotice`) handler as `Shell.jsx:468–471`.

### Risk Assessment
**HIGH** — The `storeRevision` misconception will directly break the waiting count feature and its tests unless replaced with a repository subscription.

---

## 16-12

### Summary
Folds Search, Import, and Export into the library `BarList` ("Tools") from 724 to 1099 (`D-09`) with thorough width/cut conformance (`16-tools-conform.mjs`) and behind-state Export proof. Direct verification against `app/src/styles/shell.test.js` and `app/src/ui/Shell.jsx` exposes **two HIGH-severity blockers**: `shell.test.js` forbids non-`.place` rules inside `@media (max-width: 1099.98px)`, and `closeImportErrors` cannot focus Tools without a `ref` on `BarList`.

### Strengths
- Checks all eight boundary widths (`1024, 900, 760, 724, 1100, 1099, 984, 983`) in both WebKit and Chromium, including the accessible name keeping the second phrase at `983`.
- Keeps `<input type="file">` outside `BarList` so closing the list when choosing Import never unmounts the file input before `onChange` fires.
- Tests behind-device Export from the Tools list at 1024, proving `STORE-04` at iPad portrait width too.

### Concerns
- **HIGH — Editing `shell.css` at `1099.98px` violates `app/src/styles/shell.test.js:120–131` and `tabindex-scan.test.js`:** Task 1 instructs: "In `shell.css` add only what the board's CSS adds for the tools at these widths (the gaps, the list's place under Tools with the panel's z-index)"—and runs `src/styles/shell.test.js` without modifying it. In `app/src/styles/shell.test.js:120–131`, EVERY rule under `@media (max-width: 1099.98px)` is asserted to start with `.place ` and match `/\.(nb|ing|search)__/`; line `162` pins `shell.css` to **exactly 6** `@media` blocks; and `tabindex-scan.test.js:22` forbids any `.sc-` class in `shell.css`! Worse, `.shell__tools` (`app/src/styles/shell.css:185–189`) *already* declares `gap: var(--gap-m)` (20px) and `BarList.css` (`round-4-bar-list.html:1296–1298`) *already* positions `.sc-barlist__list` with `z-index: var(--app-z-import-errors)`. `shell.css` likely needs **zero** edits, and if any edit is needed, `shell.test.js` must be updated deliberately.
- **HIGH — `closeImportErrors` (`Shell.jsx:391`) cannot return focus to Tools without `BarList` forwarding `ref`:** Currently `Shell.jsx:391` does `(below724 ? moreSummaryRef : importRef).current?.focus()`. Between 724 and 1099, `importRef` is unmounted (`null`), so Task 2's test ("a refused file opens the Import error panel and its Close puts focus on Tools") requires `toolsRef` passed to `<BarList ref={toolsRef} />`, which Plan `16-04` did not specify.
- **MEDIUM — `useBelow1100` must be Node-guarded:** `app/src/ui/useBelowDesktop.js:8–14, 18, 42` carefully guards `typeof window !== 'undefined' && typeof window.matchMedia === 'function'` because static-markup tests run under Node. Ensure `useBelow1100` copies that exact guard.
- **LOW — Fly-out focus trap with open `BarList`:** `Shell.jsx:361–364` gathers `headRef.current.querySelectorAll('a[href], button')` while the fly-out is open. Closing `BarList` when the fly-out opens (already planned) keeps the trap's stop list clean.

### Suggestions
- Verify `tools-from-724-to-1099.html` CSS against `shell.css:185–189` and `BarList.css`: if no `shell.css` change is needed, drop `app/src/styles/shell.css` from `files_modified`; if one is genuinely needed, add `app/src/styles/shell.test.js` to `files_modified` and update its media-block assertions intentionally.
- Coordinate with Plan `16-04` to expose `ref` on `BarList` and update `Shell.jsx:391` to `(below724 ? moreSummaryRef : below1100 ? toolsRef : importRef).current?.focus()`.

### Risk Assessment
**MEDIUM-HIGH** — Clear contract collision with `shell.test.js` and `BarList` `ref` dependency; both are straightforward to resolve cleanly.

---

## 16-13

### Summary
Provides rung 4 of the test ladder (`16-first-copy-walk.mjs` in Playwright WebKit: empty device + offline reopen, real `38c7c158` version-10 profile upgrade, two tabs, second identity) and writes the required `STORE-06` update-pattern document. Tracing the `--old-profile` service-worker lifecycle uncovers a **HIGH-severity flaw** in how Task 2 expects the browser to switch from the old build to the new build.

### Strengths
- Uses `git archive 38c7c158 app` in a scratch directory with linked `node_modules`, proving `STORE-06` ("tried on a copy in the old shape") against real WebKit IndexedDB without dirtying the working tree.
- Real offline verification (`server.stop()` waiting until the port refuses, inherited from `15-offline-walk.mjs:182–185`) plus two-tab and second-identity checks in WebKit.
- Writes `.planning/notes/2026-12-13-update-pattern.md` and mirrors the single pointer bullet from `CONVENTIONS.md` to `.claude/CLAUDE.md` by hand (no `generate-claude-md`).

### Concerns
- **HIGH — `--old-profile` calls `reload` over an active Phase 15 service worker, which will NOT load the new Phase 16 build:** Trace Task 2's sequence:
  1. Serve the `38c7c158` build (Phase 15) on a fixed port and interact with it in WebKit → Phase 15's service worker installs and precaches `38c7c158`'s `index.html` and JS (`DB_VERSION = 10`).
  2. Stop the old server, start the new Phase 16 build at the same origin and port, and **reload**.
  3. By Phase 15's own `OFFL-02` design (no `skipWaiting` on install), the active `38c7c158` service worker intercepts the reload and serves **`38c7c158` (`DB_VERSION = 10`) from cache**, while the Phase 16 service worker sits in `waiting` and offers the **Update** button!
  4. Simply calling `reload()` will leave the page on `DB_VERSION = 10` with no `Getting your copy` panel! To actually transition to the Phase 16 build, the walk must either press the **Update** button (just like `15-offline-walk.mjs --update` does—which ALSO proves kept-draft flush across the 10→11 upgrade!) or close every page in the context and open a new one after the waiting worker installs.
- **LOW — `--second-identity` verification of D1 isolation:** Ensure `--second-identity` verifies both makers exist in the local D1 (`SELECT count(*) FROM makers` === 2, and each `maker_id` has 39 rows) and not just that the second browser sees 39 seed records.

### Suggestions
- In `--old-profile`, after starting the Phase 16 server at the same port, trigger `visibilitychange` (or reload to fetch `sw.js`), wait for `Update` (`waitForUpdate`), and click `Update`—proving the real user path: Phase 15 Update flushes the kept plan draft → reloads into Phase 16 → upgrades IDB 10→11 → runs `Getting your copy` → keeps the plan draft and removes the device-only recipe.
- In `--second-identity`, assert `makers` count is 2 and each maker's `records` count is 39 via `wrangler d1 execute --local`.

### Risk Assessment
**MEDIUM** — The `--old-profile` SW-lifecycle trap would fail on first run, and fixing it by clicking Update makes the test much stronger.

---

## 16-14

### Summary
Clean provisioning plan gated on Mark's D16 approval and per-device Export confirmation before creating the remote D1 database and populating real `database_id` and `ACCESS_AUD` values in `wrangler.jsonc`. Contains one factual error in Mark's UAT row text and one missing permission-failure fallback in Task 3.

### Strengths
- Enforces both hard gates (`D-06` approval in `16-RECORD.md` and `check-export-before-copy`) before any remote D1 write or deploy.
- Probes token permissions via `cf.mjs d1 list` first so Mark is not asked to edit his token unnecessarily.
- Keeps migrations out of provisioning—leaving the first remote schema write to `deploy.mjs`'s announced `MIGRATE` step in Plan `16-15`.

### Concerns
- **MEDIUM — Wrong exported filename in `check-export-before-copy` row text:** Task 1 writes `Expect: a file named for today`, whereas `app/src/ui/Shell.jsx:430` hardcodes `anchor.download = 'sprinkles-store.json'` (Plan `16-15` Task 1 has the right name: `sprinkles-store.json`). Mark will see `sprinkles-store.json`, not a dated filename.
- **MEDIUM — No recovery checkpoint in Task 3 if `d1 list` passed but `d1 create sprinkles` fails on missing D1 Edit:** Flagged assumption A2 explicitly observes that `d1 list` proves read access only and `d1 create` is the first write, yet Task 3 is `type="auto"` with no specified stop-and-write-`todo-token-d1` branch if `cf.mjs d1 create sprinkles` exits non-zero due to 403/permission denied.

### Suggestions
- Fix `check-export-before-copy` Expect line to `a file named sprinkles-store.json`.
- Add an explicit branch in Task 3: if `cf.mjs d1 create sprinkles` fails with an authorization/permission error, append `todo-token-d1` to `16-device-checks.md`, stop with a checkpoint for Mark to add `Account > D1 > Edit`, and retry `d1 create sprinkles` on resume.

### Risk Assessment
**LOW** — Well-gated provisioning; both issues are easy one-line fixes.

---

## 16-15

### Summary
Brings the phase together with `16-check.sh`, the first announced deploy of the data API, the LAN dev-entry server (`--serve-lan` / `--serve-lan --ahead`), and Mark's end-of-phase UAT rows. Checking `16-check.sh` against `15-check.sh` and tracing the UAT rows reveals two notable gaps: dropped regression checks in `16-check.sh` and an orphaned assumption (`A1`) with no measurement row.

### Strengths
- Reuses `15-check.sh`'s strict `step`/`need` structure (`15-check.sh:44–69`) ending in `PHASE16 PASS` with no exceptions.
- Smart two-step LAN sequence (`check-first-copy-lan` → restart `--serve-lan --ahead` on the same port → `check-update-needed-lan`) keeps the iPad's origin and joined IndexedDB intact so it genuinely tests `Update needed` on a joined device.
- `check-api-inside` opening `https://sprinkl.es/api/state` in Safari actually DOES prove `A3` cleanly: without a verified `Cf-Access-Jwt-Assertion` from Access, the Worker returns `403 {"error":"signin"}`; getting `400 {"error":"dataversion"}` proves Access sent the assertion and the Worker verified it before reaching the header check.
- Records WebKit pre-walk results per row in `16-RECORD.md` before handing rows to Mark.

### Concerns
- **HIGH — `A1` (production D1 no-op write accounting) has no row or step to measure it:** Task 3 adds `## Open at UAT` "naming A1, A3 and A5 with the row that answers each", and Flagged assumptions says `A1` is answered at UAT by Mark's rows and D1 query counts—yet Task 1 creates rows for `A3` (`check-api-inside`) and `A5` (`check-worker-cpu`), and **NO row or post-UAT dashboard/GraphQL step for `A1`** (`16-RESEARCH.md:178` specifically identified `Metrics > Row Metrics` or GraphQL Analytics after a repeat request as the measurement path for `A1`).
- **MEDIUM — `16-check.sh` drops regression checks that Phase 16 directly touches:** Compare `16-check.sh` (Task 1) to `15-check.sh:19–21, 89–101`:
  - Drops `15-board-library.mjs` (even though Plan `16-04` edits `BarButton.jsx`!).
  - Drops `15-policy-conform.mjs` (even though Plan `16-16` edits `ReadingLayout.jsx` and `ReadingLayout.css`, which `PrivacyPage.jsx` uses!).
  - Drops `15-offline-walk.mjs --pens` and `15-offer-conform.mjs` (even though Plans `16-10`–`16-12` edit `Shell.jsx`).
- **MEDIUM — `check-api-inside` Expect line may confuse Mark:** Opening `https://sprinkl.es/api/state` directly in Safari returns HTTP 400 with `{"error":"dataversion"}` (because a browser navigation sends no `X-Sprinkles-Data-Version` header). Saying only "Expect: a short JSON line naming dataversion, not the login page" without clarifying that `{"error":"dataversion"}` (and NOT `signin`) is the exact passing response risks Mark reporting an "error" JSON as a failure.
- **MEDIUM — Precondition handoff on `PRODUCT.md`:** Task 1 halts if Sid's Impeccable `document` edit to `PRODUCT.md:13, 119` hasn't landed on `main`, yet `16-01` only mentions routing it to Sid in `<output>`. Make sure the orchestrator treats Sid's `PRODUCT.md` update as an explicit wave-1-post step so Wave 10 isn't blocked.
- **LOW — `check-update-needed-lan` doesn't name the concrete save action:** "save a change, Expect '· 1 waiting'" works better with a specific 1-step edit (e.g., rename a recipe or save a next version) so Mark doesn't try editing a kept draft (drafts don't count as waiting!).

### Suggestions
- Add a row (or fold into `check-worker-cpu` as a D1 Row Metrics check after Mark opens `sprinkl.es` twice) to actually measure `A1`, or explicitly move `A1` measurement to Phase 18 (`STORE-05`) rather than listing an unbacked row under `Open at UAT`.
- Add `15-board-library.mjs`, `15-policy-conform.mjs`, `15-offer-conform.mjs`, and `15-offline-walk.mjs --pens` to `16-check.sh`.
- Word `check-api-inside`'s Expect line explicitly: `Expect: {"error":"dataversion"} (not signin and not the login page)`.
- Specify a concrete saved-record edit in `check-update-needed-lan` (e.g., open a seed recipe, start Next version, Save) so a kept draft isn't mistaken for a waiting save.

### Risk Assessment
**MEDIUM** — Good end-to-end orchestration; restoring the dropped Phase 15 checks in `16-check.sh` and resolving `A1` closes the verification gaps.

---

## 16-16

### Summary
Adds the undated `ReadingLayout` variant (decision 44) and the `second` phrase on `BarStatusItem` (hidden visually from 983 down while staying in the link's accessible name). Checking `app/src/ui/library/BarStatusItem.css` catches a **HIGH-severity Flexbox layout bug**: making `.sc-status__second` a direct child of `.sc-status` inserts an unwanted 6px flex gap above 983px.

### Strengths
- Cleanly splits decision 44 and `BarStatusItem`'s `second` prop out of `16-04` so both wave-1 library plans fit one executor context cleanly.
- Visually-hidden clip pattern copied from `app/src/styles/app.css:42–49` (`--app-size-visually-hidden`, `clip-path: inset(50%)`) passes every rule in `app/src/ui/library/library-source.test.js:68–118`.
- Adding an inert `<Still>` in `ComponentsPieces.jsx` stays inside `[inert]`, keeping `app/src/ui/ComponentsPage.test.jsx:57–59` green.

### Concerns
- **HIGH — Direct-child `<span className="sc-status__second">` adds an extra 6px flex `gap` inside `.sc-status` above 983px:** In `app/src/ui/library/BarStatusItem.css:12–16`:
  ```css
  .sc-status {
    display: inline-flex;
    align-items: center;
    gap: var(--gap-xs); /* 6px */
  }
  ```
  Currently (`app/src/ui/library/BarStatusItem.jsx:38–39`), `.sc-status` has two flex items: `<StatusMark />` and `{children}`. Appending `<span className="sc-status__second">` as a sibling direct child creates a **third** flex item, inserting an extra **6px `gap`** between `"Update needed"` and `" · 1 waiting"` at desktop/landscape widths! That will fail width conformance against `update-needed.html` (Plan `16-11` Task 3) and `tools-from-724-to-1099.html` (Plan `16-12` Task 3). Furthermore, `position: absolute` on `.sc-status__second` below 983px has no `position: relative` on `.sc-status`, anchoring it to the nearest positioned ancestor.
- **MEDIUM — Omitting `"This device, "` from the link's accessible name contradicts Mark's recorded decision:** Plan `16-16`'s Flagged assumption notes that `.planning/sketches/021-sync-in-the-bar/README.md:55, 108` (`decide-p16-device-page-name`) specifies the link's accessible name as `"This device, 3 changes waiting"` / `"This device, 3 things to look at, 12 waiting"`, yet omits the prefix because the board HTML omitted it. Leaving a confirmed decision unimplemented until verify risks rework in `16-11` and `16-12`.

### Suggestions
- Wrap `{children}` and `{second ? <span className="sc-status__second">{` · ${second}`}</span> : null}` inside a single `<span className="sc-status__text">` so `.sc-status` keeps exactly two flex items (mark + text) and zero extra gap above 983px; add `position: relative` to `.sc-status` so the visually-hidden span stays anchored inside the link box at `<= 983.98px`.
- Confirm with Sid/Mark before `16-11` whether `BarStatusItem` (or its caller in `Shell.jsx`) should include a visually-hidden `"This device, "` prefix per `decide-p16-device-page-name`.

### Risk Assessment
**MEDIUM** — The 6px flex-gap bug is guaranteed to trip board conformance if not fixed via a wrapper `<span>`.

---

## 16-17

### Summary
Completes `FirstCopyPanel` (`Stopped`, `Too old` with/without offered build, `D-10`'s Ready without the offline sentence, focus movement, polite announcements, two-tab test) and holds all five drawn states to `getting-your-copy.html` (`16-copy-conform.mjs`). Carries forward the `/privacy` dead-end bug from `16-10` plus two smaller wiring gaps on `Update` and announcements.

### Strengths
- Explicitly tests `D-10` both ways in jsdom (with and without active service worker / secure context) and includes a guard-mutation check on the acceptance criterion so dropping the `D-10` branch fails the test.
- Holds all five drawn states of `getting-your-copy.html` side by side in both WebKit and Chromium, using real `worker-dev` + `makeBuildB` for `Ready` and `Too old with Update`.
- Enforces `decision 4` mechanically (`grep -c 'Export' app/src/ui/FirstCopyPanel.jsx` `-eq 0`).

### Concerns
- **HIGH — Task 2 explicitly locks in the broken `/privacy` dead-end:** Task 2's `<behavior>` requires: `"the panel stands in the Outlet's place at /, /notebook and /privacy alike"`. Because both Working and Stopped render `<TextLink to="/privacy">Privacy and network policy</TextLink>` (`getting-your-copy.html:1303`), enforcing that `/privacy` also shows `FirstCopyPanel` makes the policy link a dead loop and prevents reading the policy before joining (`POLICY-01`).
- **MEDIUM — `Too old` Update button omits `busy` and `flush-failed` handling:** `getting-your-copy.html:1303` explicitly states: `"Pressed, either reads 'Updating' and the page reloads into Getting your copy."` Task 2 only tests that pressing Update calls `useNewBuild().take`, without wiring `busy` (`Updating`) or `flush-failed` notice feedback (matching `Shell.jsx:468–471`).
- **MEDIUM — Spoken line for `Too old` and live-region collision with `Shell.jsx:590`:** Task 2 specifies spoken lines for Working (`"Getting your copy."`), Ready, and Stopped (`"Couldn't finish."`), but omits whether `Too old` speaks `"Update needed."`—and does not resolve how `FirstCopyPanel`'s announcements share or sit beside `Shell.jsx:590`'s `"Update ready."` when `Too old` and `showUpdate` are both true.
- **LOW — Two-tab jsdom test isolation:** Two simulated tabs in jsdom share one module-level `repository` singleton unless each mounts with its own `createRepository()` (or shares one IDB via two `FirstCopyProvider` trees). Ensure the test actually mounts two independent `FirstCopyProvider` trees so they do not share React state.

### Suggestions
- Change Task 2's route behaviour so `/`, `/notebook`, and other routes render `FirstCopyPanel` while `/privacy` renders `PrivacyPage` (under the reduced bar while `!joined`, with a Back link returning to the panel), and add a test that clicking "Privacy and network policy" from `Couldn't finish` actually opens `PrivacyPage`.
- Wire the `Too old` Update button to `busy` (`{busy ? 'Updating' : 'Update'}`) and surface `'flush-failed'` through the page notice, matching `Shell.jsx:468–471`.
- Use the dedicated status live region suggested in `16-11` so first-copy announcements and `"Update ready."` never overwrite each other, and confirm whether `Too old` announces `"Update needed."`.

### Risk Assessment
**MEDIUM** — The `/privacy` link conflict is a definite UX bug that needs a coordinated fix with Plan `16-10`.

---

## Cross-Plan Summary & Overall Risk Assessment

**Overall Phase Risk: MEDIUM-HIGH** (all architectural choices, security controls, and test-ladder rungs are strong, and every defect found is concrete and fixable before execution).

### Must-Fix Blockers Before Execution (HIGH)
1. **Waiting count never updates on Save (`16-03` + `16-11`):** `Shell.jsx:255, 576` only increments `storeRevision` on Import, never on recipe/version/batch saves (`CreationPage.jsx:780`, `useVersionPen.js:215, 257`, `useBatchRecording.js:451, 480`, `RecipePage.jsx:436`). Add a lightweight `onRecordsChanged` listener in `repository.js` (`16-03`) and subscribe `DeviceState` (`16-11`) to it.
2. **Places button crash during first copy (`16-10`):** Keeping the Places button in `Shell.jsx:595–606` while omitting `<nav id="places" ref={navRef}>` creates a broken `aria-controls`, an inescapable scrim, and a `TypeError` on Tab at `Shell.jsx:363`.
3. **Broken "Privacy and network policy" link on `FirstCopyPanel` (`16-10` + `16-17`):** `getting-your-copy.html:1303` links to `/privacy`, yet `16-10`/`16-17` replace `<Outlet />` on `/privacy` too. Exempt `/privacy` from the panel replacement while keeping the reduced bar.
4. **6px flex-gap bug in `BarStatusItem` (`16-16` → breaks `16-11` & `16-12` conformance):** `.sc-status` (`BarStatusItem.css:14–16`) is `inline-flex; gap: var(--gap-xs)`. Wrapping `{children}` and `.sc-status__second` in a single `<span>` avoids an extra 6px gap above 983px.
5. **`tabindex-scan.test.js` fails on `BarList.jsx` (`16-04`) + missing `ref` (`16-04` → `16-12`):** Add `'ui/library/BarList.jsx'` to `SHARED_CONTROL_FILES` in `app/src/ui/tabindex-scan.test.js:38–45`, and forward `ref` to the Tools `BarButton` for `closeImportErrors` (`Shell.jsx:391`).
6. **`shell.test.js` blocks `.shell`/`.sc-` rules at `1099.98px` (`16-12`):** Verify whether `shell.css` needs any edit at all (since `.shell__tools` already has `gap: var(--gap-m)` and `BarList.css` positions the list); if it does, include `app/src/styles/shell.test.js` in `16-12`.
7. **Intra-plan ordering and cross-plan test breakages (`16-06`, `16-07`→`16-08`, `16-13`):**
   - `16-06`: Task 1's `worker/test-setup.js` calls `applyD1Migrations(env.DB, ...)` before Task 2 adds `d1_databases` to `wrangler.jsonc`.
   - `16-07`→`16-08`: `16-08` adding `ensureSeeded` before routes flips `api.workers.test.js`'s `GET /api/state` from `seq: 0, total: 0` to `seq: 39, total: 39`; `16-08` must also carry `addedIn` on `SEED_RECORDS` so `rev 2` assigns `seq = 40`.
   - `16-13`: `--old-profile` reloading over an active Phase 15 service worker stays on build A (`DB_VERSION 10`); drive the real **Update** button instead.
8. **Supply-chain install gap (`16-02`):** Task 3's main-checkout install omits `--ignore-scripts` and bypasses the verified lockfile.
9. **Unmeasured assumption `A1` (`16-15`):** `16-15` lists `A1` under `Open at UAT` with no row measuring it.

### Key Medium-Severity Cleanups
- Reorder `worker/api.js` checks (`16-07`) so `503 updating` (`central_meta.data_version !== options.dataVersion`) runs before `426`, and guard `pathname === '/api' || pathname.startsWith('/api/')` so `/apis` stays 200.
- Add `sheetCodeProblems`, `catalogConflicts`, referential integrity, and non-advancing cursor guards to `runFirstCopy` (`16-09`).
- Coordinate polite live-region announcements (`"Update ready."`, `"Update needed."`, first-copy states) cleanly in `Shell.jsx` (`16-11`, `16-17`), and wire `busy` + `flush-failed` on Update buttons in `ThisDevicePage` and `FirstCopyPanel`.
- Fix `check-export-before-copy` Expect filename (`sprinkles-store.json`, not "named for today") in `16-14`, restore the four dropped Phase 15 checks in `16-check.sh` (`16-15`), and sweep `.planning/PROJECT.md:88` in `16-01`.


---

## OpenCode Review (opencode-astra63)

I found a gap in the replacement check: `validateStoreFile` validates individual records, but the app checks parent links and Sheet codes later, during import. I’ll test that distinction against the seed and trace the upgrade and release checks against the existing code.
The local probes confirmed that the validator accepts a missing recipe, duplicate Sheet codes, duplicate version IDs, and even an empty record set. I also confirmed that two `createRepository()` calls share one database, so that setup tests two tabs, not two devices. I’ll include concrete acceptance checks for both gaps.

## 16-01

**Summary:** The approval sequence is appropriate for POLICY-03, but the plan unnecessarily reopens a settled product decision and leaves contradictory statements in authoritative project documents. The decision register should tell one consistent story before the central store is provisioned.

**Strengths**

- The revised-decision format has a genuine precedent. `product-requirements/03-decision-register.md:404-427` records D14 with an explicit status, rationale, boundaries and superseded proposal.
- The blocking approval and second-look procedure in `16-01-PLAN.md:132-164` implements D-06's requirement that Mark approve the actual wording, including revisions, before central writes.
- The proposed row checker reuses a working mechanism. `.planning/phases/15-sprinkles-opens-with-no-connection/15-row-check.mjs:66-81` checks ID uniqueness, kind prefixes and exactly one recommended decision option.

**Concerns**

- **HIGH — The `file-number` option contradicts D-03.** `16-01-PLAN.md:111,162` offers to couple the data version to the export format, including changes unrelated to record shape. `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-CONTEXT.md:32-36` and `.planning/REQUIREMENTS.md:34` explicitly require the data version to rise only when record shape changes. The option's own explanation acknowledges this conflict.
- **MEDIUM — The documentation sweep misses the product packet's entry point.** `product-requirements/README.md:22-25` explicitly says storage and synchronization architecture remain open. It is the first document future planners are instructed to read. `.planning/PROJECT.md:123` also says the open decision governs; appending a sentence rather than replacing that assertion leaves a contradiction.
- **MEDIUM — The proposed status is internally inconsistent before approval.** `16-01-PLAN.md:109` instructs the executor to credit Mark's approval and describe D16 as settled while the section's status still says proposed.
- **LOW — The schema checkpoint exceeds the discretion originally delegated.** `16-CONTEXT.md:87-91` assigns names and starting values to implementation discretion. The alternative schema would require substantial replanning, rather than merely settling names.

**Suggestions**

- Remove `file-number` as an executable alternative. Record the independent number and header as the implementation proposal.
- Keep the register visibly proposed until approval, then update the table, section and current-tense references together.
- Include `product-requirements/README.md` in the sweep and check both affected statements in `PRODUCT.md:13,119`.
- Record the complete approved paragraph or its digest, rather than only its first sentence, so later verification can detect wording drift.

**Risk assessment: MEDIUM.** The approval mechanism is sound, but an offered answer could invalidate the protocol assumed by the remainder of the phase.

## 16-02

**Summary:** Exact pins, an independent installation and lockfile comparison are sensible. The remaining weakness is that the installation used for execution is not necessarily the dependency tree whose lockfile was reviewed.

**Strengths**

- The selected versions match the repository's established exact-pin convention in `app/package.json:13-31`.
- The existing Vitest and Wrangler versions are genuinely the ones assumed by the research: `app/package.json:27,31`.
- The comparison at `16-02-PLAN.md:100` checks every existing lockfile entry for removal or version movement, providing considerably better protection against incidental upgrades than reviewing the two manifest lines alone.

**Concerns**

- **MEDIUM — The final installation is not tied to the reviewed lockfile.** `16-02-PLAN.md:116-124` installs with `--no-save` into the main checkout, potentially before the branch's lockfile lands. Its verification checks package-file existence, not installed versions or resolution in the checkout that will execute the next plan.
- **MEDIUM — The install-script prohibition is stronger than its verification.** `16-02-PLAN.md:25,95-100` examines the two direct packages and disables scripts for the scratch installation. The main installation does not use the same restriction. The existing lockfile already contains packages with installation scripts at `app/package-lock.json:5111,5402,8838`.
- **LOW — One acceptance criterion assumes a particular worktree layout.** `16-02-PLAN.md:107` treats the absence of `node_modules/jose` as evidence that the lockfile-only operation was used. That is unreliable when dependencies are shared or already installed.

**Suggestions**

- Make the merged, reviewed lockfile the input to the dependency installation used for subsequent execution.
- Verify both installed package versions and their successful resolution from the actual execution directory.
- Define the installation-script rule in terms of newly introduced packages, and inspect the added dependency entries accordingly.

**Risk assessment: MEDIUM.** The dependency choices are reasonable; reproducibility across the main checkout and linked worktrees needs tightening.

## 16-03

**Summary:** This is the most consequential local-storage plan. The proposed transaction boundary is strong, but the draft rule does not implement the approved fit condition, and there are defects in the proposed upgrade proof. The plan also overlooks an existing record-comparison helper.

**Strengths**

- The guarded store additions fit the actual upgrade structure. `app/src/store/db.js:36-77` confines destructive reset behavior to profiles below version 10 and creates stores conditionally.
- The transaction pattern is appropriate. `app/src/store/repository.js:387-428` demonstrates the necessary combination of queued requests, explicit abort on synchronous failure, and handling outstanding rejected promises.
- Checking the joined marker inside the same readwrite transaction as the replacement is the right mechanism for serializing competing first-copy attempts.
- Existing tests already establish a useful preservation baseline at `app/src/store/db.test.js:438-463`.

**Concerns**

- **HIGH — Membership in the version-ID set is insufficient to preserve a draft.** `16-03-PLAN.md:145-149` deliberately postpones fit checking. D-04 requires both presence and a successful fit test. `app/src/domain/draft.js:307-341` checks the version's shape, catalog, draft values and, for amendments, the presence of the amended batch. A retained version can lose the particular batch a draft amends.
- **HIGH — A stale retained edit can affect other workflows before restoration.** `app/src/domain/firstVersion.js:50-55` treats a fitting edit-shaped draft as an active edit, and `app/src/ui/Shell.jsx:307-315,488-495` uses retained drafts to refuse Import. Leaving cleanup until someone visits the affected version can therefore produce observable incorrect behavior.
- **MEDIUM — The proposed export equality proof will fail.** `app/src/store/transfer.js:793-807` generates a new `exportedAt` value on each invocation. I confirmed this with two exports of an unchanged in-memory repository: `exportedAt` was the only differing field. Also, `app/src/store/repository.js:554` creates the repository singleton at module evaluation, so an incorrectly ordered fixture import can upgrade the database before the purported pre-upgrade measurement.
- **MEDIUM — Unknown draft handling needs an explicit guard.** `app/src/domain/draft.js:557-561` throws for unknown kinds. The proposed behavior says malformed drafts should be discarded, which requires checking the kind before calling `draftFamily`, or handling its exception deliberately.
- **LOW — There is already an exact comparison primitive.** `app/src/domain/firstVersion.js:58-81` exposes `sameRecord`, which ignores object-key order, preserves array order and distinguishes primitive types. A new equality implementation risks unnecessary divergence.
- **LOW — The `idb` prohibition names the wrong file.** `16-03-PLAN.md:44` names `repository.js`; the actual importer is `app/src/store/db.js:1,86-91`.

**Suggestions**

- Pass the incoming versions, grouped batches and catalog to the pure draft-selection function. Use `draftMatchesVersion`, `draftMatchesCreate` and `draftMatchesEdit` as appropriate.
- Add fixtures for an amendment whose batch disappeared, a retained version with an incompatible row structure, and malformed draft kinds.
- Compare normalized exports with a fixed clock or exclude only `exportedAt`. Construct the old profile before loading modules that open the live database.
- Exercise the failure case on an **unjoined** database, including a failure after draft deletion has been queued. Assert the marker, bases, records and drafts all roll back.
- Reuse `sameRecord` unless measurement demonstrates a need for a different implementation.

**Risk assessment: HIGH.** This operation permanently replaces local records. The distinction between a draft's target existing and the draft still fitting must be resolved before implementation.

## 16-04

**Summary:** The component's interaction specification is unusually clear, but two mandatory verification claims are incompatible with the existing repository. The raw-control scan needs a narrowly scoped amendment, and the cited board runner currently launches only WebKit.

**Strengths**

- `app/src/ui/library/BarButton.jsx:28-47` already forwards a ref and accessibility attributes, fixes literal `tabIndex={0}`, and prevents caller styling. Reusing it for Tools is appropriate.
- The proposed disclosure behavior closely matches `.planning/sketches/018-control-library/CONTRACT.md:94-100`, including keyboard order, Search as a link, Import and Export as buttons, and the absence of menu-style arrow keys.
- The requirements for a controlled open state and removal of the closed list from the DOM give the shell a usable integration contract.

**Concerns**

- **HIGH — The existing scan will reject the proposed row buttons.** `app/src/ui/tabindex-scan.test.js:38-44` enumerates the files permitted to render raw buttons. `rawControlsOutsideShared` at lines 191-193 applies that list, and the real-tree test at lines 495-514 scans all source JSX, including library files. `BarList.jsx` is absent from the list and the plan's modified-file manifest omits the scanner.
- **MEDIUM — The two-engine acceptance claim is unsupported.** `.planning/phases/13-the-component-library/13-board-check.mjs:98,328-332` imports and launches WebKit only. The command in `16-04-PLAN.md:99` cannot establish Chromium conformance.
- **MEDIUM — Escape can reach an underlying pen.** `app/src/ui/RecipePage.jsx:301-315` installs a document-level Escape listener that cancels an untouched pen. The existing Places disclosure deliberately intercepts Escape in capture at `app/src/ui/Shell.jsx:345-358,375-376`. The new list needs equivalent protection.
- **LOW — The focus-return interface is underspecified.** The proposed props at `16-04-PLAN.md:96` omit an explicit Tools-button ref contract, although the shell must later restore focus to that button after closing an Import error panel.

**Suggestions**

- Add only `ui/library/BarList.jsx` to the shared-control allowlist, with a planted failure showing that other library files remain covered.
- Add a Chromium-capable runner or explicitly assign that proof to a later conformance run that exercises the same component states.
- Specify propagation handling and test Escape while an untouched recipe pen is underneath the list.
- Expose the native Tools button's ref and define how the component combines it with its own focus-management ref.

**Risk assessment: HIGH for execution readiness; MEDIUM for the component itself.** The component design is viable, but the specified acceptance commands cannot all pass as written.

## 16-05

**Summary:** The staged-bundle proof is a worthwhile extension of the deploy process. The migration gate, however, currently equates a successful process exit with a completed migration. The installed Wrangler implementation shows that assumption can be false.

**Strengths**

- The staging change addresses a concrete limitation: `app/scripts/deploy.mjs:211-225` currently fetches exactly two files from the gated commit.
- Running a real dry-run bundle before migration addresses an important failure mode that the existing fake executor cannot exercise. The stage and digest infrastructure already exists at `app/scripts/deploy.mjs:54-73,263-264,338-347`.
- Extending the existing outside-target classifier is appropriate. `app/scripts/deploy-checks.mjs:81-94` already requires a positive redirect to the configured Access host for a main target.

**Concerns**

- **HIGH — `MIGRATE PASS` can be printed without applying a migration.** `16-05-PLAN.md:106` uses the spawn path and treats exit 0 as proof. `app/scripts/deploy.mjs:49-51` inherits terminal input. The installed Wrangler implementation at `app/node_modules/wrangler/wrangler-dist/cli.js:121398-121404` returns normally when the confirmation is declined. Its noninteractive behavior is different, as shown at lines 35884-35888.
- **HIGH — A successful migration followed by a failed upload lacks a concrete recovery procedure.** `app/scripts/deploy.mjs:338-361` currently rechecks and then uploads. Introducing a remote schema change between those steps creates a persistent intermediate state. A successful bundle proves resolution, not successful upload or activation.
- **MEDIUM — Migration failure is not necessarily an all-or-nothing rollback of the entire pending set.** The installed Wrangler documentation at `app/node_modules/wrangler/wrangler-dist/cli.js:121310-121315` explicitly says previous successful migrations remain applied when a later migration fails.
- **MEDIUM — The dependency tree is outside the stage integrity proof.** `16-05-PLAN.md:104` excludes the linked dependency directory from the digest. `app/scripts/deploy.mjs:350` subsequently invokes a fresh deploy operation. The plan should establish that the final bundle is generated from the same reviewed dependency tree.
- **MEDIUM — The generic database-command runner is broader than this phase needs.** `16-05-PLAN.md:165-171` proposes a general statement classifier for a handful of provisioning and measurement operations. This unnecessarily increases maintenance and verification scope.

**Suggestions**

- Define deterministic migration invocation behavior and require a postcondition that the expected migration and central data version are present before upload.
- Add cases for cancellation, zero unapplied migrations, partial migration success, and upload failure after migration success.
- Document a forward-recovery procedure and the local database compatibility constraints on reverting a build.
- Restrict the provisioning helper to named operations and the specific readouts required by the phase.
- Test that the staged tree resolves the exact reviewed dependency versions.

**Risk assessment: HIGH.** The deploy command becomes responsible for persistent remote changes; process exit alone is insufficient evidence that it is safe to upload.

## 16-06

**Summary:** The test-runtime split and version separation fit the existing stack. The immediate blocker is task ordering: the first task attempts to apply migrations through a database binding that the second task creates.

**Strengths**

- Preserving the Node default while adding a separate Worker project respects `app/vitest.config.js:3-9` and the existing per-file DOM test convention.
- The proposed shape values are accurate: `app/src/store/transfer.js:63` defines 9, `app/src/data/olive-oil.js:14` defines 6, and `app/src/domain/batch.js:21` defines 4.
- The exact configuration comparison at `app/tests/hosting-repo.test.js:25-45` provides an established mechanism for deliberately extending the approved configuration.

**Concerns**

- **HIGH — Task 1 depends on Task 2's binding.** `16-06-PLAN.md:99` applies migrations to `env.DB`; `app/wrangler.jsonc:1-10` currently contains no D1 binding. The plan's suggestion to create the migration file early does not create the binding. The binding is scheduled at `16-06-PLAN.md:122`.
- **HIGH — The alternative protocol branch is not executable as specified.** `16-06-PLAN.md:85` allows a data version of 9, while lines 147-151 and the acceptance check require 1. The migration, header tests and later device scenarios depend on a consistent answer.
- **MEDIUM — The shape pin is a reminder, not a semantic guarantee.** `app/src/domain/newRecipe.js:27,113` maintains another version constant. Its existing test at `app/src/domain/newRecipe.test.js:114` checks parity, but none of these numeric comparisons detects an unversioned change to the actual record structure.
- **MEDIUM — Cursor uniqueness is an application convention rather than a database invariant.** The proposed ordinary index at `16-06-PLAN.md:122` permits equal sequence numbers for one maker. A copy paged strictly after one sequence value can skip records when that invariant is violated.

**Suggestions**

- Establish the test binding, migration and setup together before the first workerd execution, or run the first smoke test without D1 setup.
- Specify a deterministic asset fixture for the Worker smoke test so a clean checkout without `dist` remains testable.
- Establish one data-version branch before this plan begins.
- Decide whether `(maker_id, seq)` must be unique and enforce or test that decision explicitly.
- Add a representative record-shape fixture to complement the numeric pin.

**Risk assessment: HIGH for task ordering; MEDIUM for architecture.** The proposed foundation is sound once its initialization sequence is corrected.

## 16-07

**Summary:** The request pipeline is well scoped, but several required tests cannot pass against the proposed implementation. The most important corrections concern the version-refusal contract, the existing Worker route assertions, and the difference between Worker/build version and central-store version.

**Strengths**

- The selected insertion point is correct. `app/worker/index.js:55-65` currently calls the asset binding before the application fallback, so an API branch before that call is necessary.
- `app/sw/routes.js:10-23` already excludes `api` from app routes, and `app/sw/sw.js:25-31` limits the runtime navigation route to app navigations.
- The explicit error categories and separate Node and workerd coverage at `16-07-PLAN.md:104-106,121-160` provide a reviewable contract for the client.

**Concerns**

- **HIGH — Version `0` has two contradictory expected outcomes.** `16-07-PLAN.md:104` rejects values not matching `/^[1-9][0-9]*$/` with 400. Line 160 requires `0` to receive 426. Both cannot be true.
- **HIGH — The whitespace test does not exercise the stated input.** Line 160 expects `" 1"` to fail. I verified with the local Fetch `Headers` implementation that constructing this header normalizes it to `"1"`. A request-level test will not present the original whitespace to the handler.
- **HIGH — The old route assertions need replacement, not just an additional case.** `app/worker/index.test.js:95-105` currently expects both `/api` and `/api/x` to return 404. The plan adds a 403 expectation for `/api/x` without explicitly changing that existing table.
- **MEDIUM — Migration-in-progress responses can describe the wrong version.** `16-07-PLAN.md:104` compares the request against the Worker's version before consulting central metadata. During a version-changing deployment that sequence can report the old Worker version as the current central version.
- **MEDIUM — The no-database-access assertion uses an insufficient proxy.** The proposed test at line 160 checks that no maker row appears. That establishes absence of persisted maker creation, not absence of database operations.
- **MEDIUM — The first state test becomes obsolete once seeding lands.** `16-07-PLAN.md:106` pins the initial response to sequence and total zero. That expectation cannot survive the approved first-request seeding behavior without an explicit transition.

**Suggestions**

- Write a single table specifying malformed, valid-but-different and centrally unavailable version cases before implementing the handler.
- Use a genuinely older positive version against a newer test configuration to prove the behind case.
- Amend the existing API route assertions while retaining the separate `cdn-cgi` and `/apis` cases.
- Exercise the migration gap explicitly, and ensure the service-unavailable response takes precedence whenever the running Worker cannot safely interpret the central schema.
- Assert database-operation absence directly in the relevant handler tests.

**Risk assessment: HIGH.** The implementation and test specifications currently disagree about externally observable protocol behavior.

## 16-08

**Summary:** The guarded seed and additive ledger are the correct architectural direction. The plan needs a more precise definition of the one-time write, the repeat path, sequence allocation, and the transition from an unseeded state handler to a seeded one.

**Strengths**

- The proposed source is correct. `app/src/data/seed-recipes.js:74-90` assembles the complete seed and stamps each stored version with its Sheet code.
- I independently evaluated the seed through `app/src/store/seed.js:36-46`: it produces eight recipes, nineteen versions and twelve batches, matching the plan's 39-record assumption.
- The concurrency, edited-body preservation and regenerated-file comparisons at `16-08-PLAN.md:138-148` directly exercise the costly D-01 and D-02 decisions.
- Testing two makers with a changed record is materially stronger than checking record counts alone.

**Concerns**

- **HIGH — The generated seed omits the ledger field used by the researched algorithm.** `16-08-PLAN.md:115` generates `{ tbl, id, body }`; the ledger at line 148 records `addedIn`, but the plan never specifies how it reaches the runtime. `16-RESEARCH.md:369-383` uses that value to select newly introduced records.
- **HIGH — Repeat requests can still execute maker-creation statements.** `16-07-PLAN.md:104` specifies an insert-then-select maker lookup. `16-08-PLAN.md:140` requires that a repeat request issue no write statement. An ignored insert is still a submitted write statement, even if it changes nothing.
- **HIGH — The existing state test will become red.** The new seed is required to run before either route answers, while `16-07-PLAN.md:106` requires an initial state of zero records. `worker/api.workers.test.js` is not included in this plan's modified files.
- **MEDIUM — Later seed sequence allocation is ambiguous.** `16-08-PLAN.md:115,141` says to use each record's position, but also requires that a single newly added record receive the next sequence. Enumerating the entire 40-record seed for a maker already holding 39 does not naturally produce sequence 40.
- **MEDIUM — The query-budget assumption contradicts the research.** `16-08-PLAN.md:102` suggests chunking above roughly 45 records, whereas `16-RESEARCH.md:166` says a batch counts as one query for this particular limit. Premature chunking could weaken the atomic-write guarantee.

**Suggestions**

- Generate `addedIn` from the committed ledger and make the generator reject missing or inconsistent ledger entries.
- Define the fast path as reading the maker first and issuing no writes when its seed revision is current.
- Specify whether maker creation is part of the guarded transaction or how an interrupted maker-only creation is safely retried.
- Update the state test in this plan to expect the seeded result, including a fresh sequence read.
- Test upgrades from seed revision 1 to 2 and directly from an empty maker to 2, with concurrent requests and the same expected sequence invariants.

**Risk assessment: HIGH.** The fixed IDs and seed source are proven; the durable revision and ordering behavior remains underspecified.

## 16-09

**Summary:** This plan contains the largest data-integrity gap in the phase. The proposed validator establishes that individual records have acceptable shapes, but it does not establish that the incoming copy is complete, internally consistent or safe to use as a replacement.

**Strengths**

- Centralizing network access is consistent with the existing source gate at `app/tests/hosting-repo.test.js:48-51,85-86,114-117`.
- `app/src/store/catalog.js:11-19` already provides a repository-only read of all five reference tables required by the proposed validator.
- The explicit separation between downloading, validating and committing is correct. `app/src/store/repository.js:387-428` provides a suitable transaction model.
- The shared written API contract is a useful mechanism for reducing differences between the fake and the real Worker.

**Concerns**

- **HIGH — `validateStoreFile` does not establish a valid replacement.** `app/src/store/transfer.js:672-675,686-735` explicitly excludes checks that require repository knowledge. Parent and recipe resolution happen at lines 835-872, Sheet-code checks at 874-881, and catalog checks at 883-908. The proposed flow at `16-09-PLAN.md:107` invokes only the first validator.

  I ran the actual validator against JSON-round-tripped seed data. The following all returned `{ ok: true, errors: [] }`:

  | Input | Result |
  |---|---|
  | Complete 39-record seed | Accepted |
  | Seed with one recipe removed | Accepted |
  | Seed with one batch removed | Accepted |
  | Two versions sharing a Sheet code | Accepted |
  | Duplicate version record | Accepted |
  | Empty recipes, versions and batches | Accepted |

  These are reasonable outcomes for some partial import files. They are not sufficient evidence for a destructive first-copy replacement.

- **HIGH — The paging loop lacks completeness and progress invariants.** `16-09-PLAN.md:107,130-135` requires a matching data version and successful parsing but does not require a constant total, strictly advancing cursor, unique record keys, matching envelope/body IDs or a final received count equal to the advertised total. A prematurely terminated successful response could therefore become the device's entire copy.
- **HIGH — The promised two-device test is actually a two-tab test.** `app/src/store/repository.js:68-86` always calls `openStore` without a database name, and `app/src/store/db.js:90-91` always opens `DB_NAME`. I confirmed with `fake-indexeddb` that a record saved through one repository is visible through a separately created repository. `16-09-PLAN.md:132` correctly describes a same-database race, but it does not provide the separate-device rung of the test ladder.
- **MEDIUM — The second-page failure case has no reachable second page with the default fixture.** The client requests 200 records and the seed has 39. The fake needs an explicit server page-size cap or a larger valid fixture.
- **MEDIUM — Post-commit failures are not clearly distinguished from pre-commit failures.** A service-worker readiness rejection or timeout after `applyFirstCopy` cannot truthfully lead to “Nothing was changed on this device.”
- **MEDIUM — The rewritten network scan may miss the actual call form.** The plan injects `fetchFn`, while `app/tests/hosting-repo.test.js:49-51` recognizes literal `fetch(` calls. The behavior of the production call site needs direct verification.

**Suggestions**

- Add a pure full-copy validator that checks the incoming records against **each other**, without resolving missing links against the outgoing local database.
- Enforce page and envelope invariants before opening the replacement transaction. Reject incomplete copies, duplicate keys, non-progressing cursors and inconsistent totals.
- Add an explicit test fixture for two independent device stores, alongside the same-database two-tab test.
- Give the fake a controllable page size and assert that the expected page requests actually occurred.
- Define a point of no return: after the transaction commits, offline readiness may affect the Ready wording, but must never produce the unchanged-device failure message.

**Risk assessment: HIGH — release blocker.** The current validation proposal can authorize an incomplete replacement. Atomicity prevents half a transaction from landing; it does not make an incomplete input correct.

## 16-10

**Summary:** The shell-level first-copy gate fits the existing route hierarchy, but its interaction with navigation, developer workflows and the scratch Worker configuration is incomplete. These are observable behavior problems, not merely implementation details.

**Strengths**

- `app/src/main.jsx:28-49` already starts the service-worker lifecycle before asynchronous store initialization. That is a good place to begin coordinating first-copy readiness.
- All current routes nest beneath `Shell` at `app/src/router.jsx:144-177`. Replacing the outlet is therefore capable of withholding recipe and editor pages during first copy.
- `app/src/ui/library/StatePanel.jsx:13-22` supplies the title ref, optional count and actions required by the board without introducing another panel abstraction.
- The proposed modification to the earlier board tool addresses a real dependency: `.planning/phases/13-the-component-library/13-board-check.mjs:344-374` waits for the components page in every fresh browser context.

**Concerns**

- **HIGH — The policy link is effectively unreachable while the first-copy gate is active.** `16-10-PLAN.md:29,108` withholds the outlet at every address. `app/src/ui/library/TextLink.jsx:54-56` navigates through React Router, and `/privacy` is itself an outlet child at `app/src/router.jsx:174-175`. Following the link can therefore show the same first-copy panel again.
- **HIGH — The reduced bar retains a button whose controlled element is removed.** `app/src/ui/Shell.jsx:595-603` renders Places with `aria-controls="places"`. Its keyboard handler at lines 351-376 expects the navigation element at lines 683-702 to exist. Removing the rail while keeping the interactive trigger creates a broken disclosure and can leave the main area inert.
- **HIGH — The dev configuration's asset path is wrong if copied literally.** Production uses `./dist` in `app/wrangler.jsonc:9`. The proposed configuration lives inside `worker-dev/`, while `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:136-143` places `dist` at the scratch site's root. The relative asset path must reflect the config's directory.
- **MEDIUM — Standard development loses its usable entry path.** `app/package.json:7` starts plain Vite; `app/vite.config.js:6-39` has no API proxy. A newly opened development profile will therefore lack the Worker responses required by this gate.
- **MEDIUM — The existing import-guard cache can become stale after replacement.** `app/src/ui/Shell.jsx:307-334` reads drafts on route or location-state changes, not when first copy commits. A draft deleted by replacement can leave a stale Import refusal if Start remains at the same location.
- **MEDIUM — “Nothing changed” needs a precise boundary.** `app/src/store/seed.js:36-46` writes local reference and seed records before the proposed first-copy run. A fresh profile is therefore not unchanged from pre-boot if the subsequent network operation fails.

**Suggestions**

- Define and test a policy-reading path during Working and Stopped that preserves the opening address and returns to the existing first-copy run.
- Resolve the Places behavior against the board before coding. Do not retain a functional-looking disclosure with no target.
- Set the dev assets location relative to `worker-dev/wrangler.jsonc`, and prove the built assets and API work from a clean scratch site.
- Provide a documented local development command that serves the API alongside the development workflow.
- Refresh shell draft state after a successful replacement and define the unchanged-device assertion relative to the pre-copy transaction state.

**Risk assessment: HIGH.** The first-copy gate affects every route on every fresh profile, and currently has no complete navigation contract.

## 16-11

**Summary:** The Update-needed experience is appropriately scoped, but the proposed refresh mechanism cannot deliver the waiting count after ordinary saves. The status provider also needs an explicit mount point and one shared Update action.

**Strengths**

- The status component already supports the required state and current-page behavior at `app/src/ui/library/BarStatusItem.jsx:23-39`.
- `app/src/ui/library/StateBlock.jsx:20-34` supports exactly one action and the proposed mark, lead and detail.
- Reading the actual exported Blob in the test is a meaningful proof. `app/src/ui/Shell.jsx:424-435` constructs the JSON download directly from the repository.
- The `/this-device` route can be added without changing the Places list, consistent with the existing standalone `/privacy` and `/components` routes at `app/src/router.jsx:171-175`.

**Concerns**

- **HIGH — `storeRevision` does not change after ordinary saves.** `16-11-PLAN.md:98` refreshes the waiting count when the store revision changes. `app/src/ui/Shell.jsx:255,512-516,575-576` increments that revision only after a successful Import. Ordinary saves go through `app/src/ui/RecipePage.jsx:436`, `app/src/ui/useVersionPen.js:215`, `app/src/ui/useBatchRecording.js:451,480` and `app/src/ui/CreationPage.jsx:780`. Those paths do not update the shell revision.
- **HIGH — The provider is described but never explicitly mounted.** `16-11-PLAN.md:98` creates `DeviceStateProvider` and consumes it in the shell. The existing tree at `app/src/main.jsx:62-67` and `app/src/router.jsx:180-182` does not contain it. Its mount point must be above both the consuming shell and routed page, or the provider must wrap a child shell component.
- **MEDIUM — Multiple `useNewBuild()` calls do not share all UI state.** `app/src/ui/useNewBuild.js:13-29` shares the external offer snapshot but owns `busy` and `refused` in each hook instance. `app/src/ui/Shell.jsx:468-471` additionally routes a failed press through the page notice. Calling `take` directly from the page can give different behavior from the bar.
- **MEDIUM — A transient check result loses previously known information.** `16-11-PLAN.md:98,122-125` treats every non-426 result as unknown. A reload without connectivity after discovering a version mismatch can therefore remove the Update-needed indication.
- **MEDIUM — The conformance setup does not produce an offered build by itself.** Restarting the server with `DEV_DATA_VERSION=2` changes the API response, but `app/src/offline/newBuild.js:98-125` depends on a genuinely waiting or newly controlling service worker. Changing an environment variable alone does not create one.

**Suggestions**

- Add a repository-level notification after committed record mutations, or an equivalent explicit save-completion event. Keep draft-only writes out of the waiting count.
- Test a same-route recipe save, a version creation, a batch save, an import and a failed save. Verify that the count reflects records, not button presses.
- Specify the provider mount and share the shell's Update state and action with the routed page.
- Use an actual second build for the offered-Update conformance cases, independently of the simulated data-version mismatch.

**Risk assessment: HIGH.** D-08 and the approved Save-while-behind experience will not work reliably with the proposed revision dependency.

## 16-12

**Summary:** The responsive Tools change is justified by the approved design, and the breakpoint coverage is strong. The plan nevertheless conflicts with existing shell tests and underspecifies how the new Import entry preserves existing behavior.

**Strengths**

- The proposed media-query hook follows a proven mechanism in `app/src/ui/useBelowDesktop.js:39-51`, including server-rendering safety and listener cleanup.
- The widths in `16-12-PLAN.md:143` cover the actual transition boundaries documented in `.planning/sketches/021-sync-in-the-bar/README.md:108-121`.
- Preserving the hidden file input outside the disclosure agrees with the current implementation in `app/src/ui/Shell.jsx:647-655` and the approved contract at `.planning/sketches/018-control-library/CONTRACT.md:98-99`.

**Concerns**

- **HIGH — Existing mandated tests directly contradict the new UI.** `app/src/ui/Shell.flyout.test.jsx:332-334` expects separate Import and Export buttons at 1024. Lines 425-432 expect focus to return to the header Import button at the same width. The mock evaluates arbitrary max-width queries at lines 35-40, so the new breakpoint will genuinely activate. This test file is absent from the plan's modified-file list.
- **HIGH — The existing Import checks must remain on the new path.** `app/src/ui/Shell.jsx:483-506` handles open pens, kept creation and edit drafts, pending draft reads, and the edit route before opening the chooser. `16-12-PLAN.md:90` describes opening the hidden input, but does not explicitly require reuse of `chooseImportFile`.
- **MEDIUM — Focus restoration needs to account for the new opener.** `app/src/ui/Shell.jsx:388-391` currently chooses only between the Import button and More. Neither is the Tools button at 1024.
- **MEDIUM — The phone-width hiding rule does not cover the new status component.** `app/src/styles/shell.css:1297-1303` hides direct `.shell__place` children. The library status link uses `.sc-status`, and the proposed Tools component has a wrapper. Their omission below 724 must be explicit.
- **LOW — Existing help text becomes inaccurate at the affected widths.** `app/src/ui/PrivacyPage.jsx:48-52` directs iPad users to tap Import and Export directly in the bar, and `PrivacyPage.test.jsx:387-393` pins those words.

**Suggestions**

- Amend `Shell.flyout.test.jsx` deliberately, preserving its phone-width and error-panel coverage.
- Wire the list's Import row through the existing synchronous `chooseImportFile` function and test every existing refusal from Tools.
- Make focus restoration select Import, Tools or More according to the active layout, including resize while the error panel is open.
- Explicitly omit the new status and disclosure controls below 724.
- Route the now-inaccurate iPad instructions for an approved wording correction.

**Risk assessment: HIGH for execution readiness; MEDIUM for shipped behavior once corrected.** The existing suite cannot pass unchanged, and the Import guard is important to the app's draft-preservation guarantees.

## 16-13

**Summary:** A real WebKit migration walk is the correct high-value integration proof. The proposed old-build transition, however, does not account for the existing service worker's deliberate waiting behavior. The written update pattern also needs more precise failure semantics.

**Strengths**

- The previous walk already provides a real server-stop mechanism at `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:175-185`, including verification that the port no longer accepts connections.
- The previous walk dynamically enumerates routes at lines 210 and 505-515, then compares online and offline outcomes at lines 538-555. This is an excellent reusable foundation for the “every route” claim.
- Building the older application separately is appropriate because `app/src/store/db.js:90-94` opens the database at an explicit version, making downgrade and migration behavior relevant.
- The proposed change classification is consistent with `.planning/REQUIREMENTS.md:36`.

**Concerns**

- **HIGH — Reloading after replacing the server does not guarantee the new build runs.** `16-13-PLAN.md:106` says to replace the server and reload. `app/sw/sw.js:7-10,33-35` deliberately avoids automatic takeover. `app/src/offline/newBuild.js:98-125` implements explicit update acceptance. An installed build A may keep serving its cached app after build B is available.
- **HIGH — The walk needs to distinguish upgrade preservation from intentional replacement.** `16-13-PLAN.md:106` inspects the final DB 11 state, where the old device-only recipe is supposed to be gone. Without an observation between upgrade and replacement, a destructive upgrade could produce the same final result.
- **MEDIUM — The second-identity proof is too weak at the browser rung.** Both identities start with identical fixed records. Counting 39 rows and checking that the first maker's count remains unchanged does not establish which record bodies the second browser received. `app/src/data/seed-recipes.js:87-90` explains why the two seed sets are identical.
- **MEDIUM — The proposed update pattern overstates rollback.** `16-13-PLAN.md:129` says a failed migration leaves the copy as it was. Wrangler's installed documentation at `app/node_modules/wrangler/wrangler-dist/cli.js:121314-121315` distinguishes rollback of the failing migration from earlier successful migrations.
- **MEDIUM — Device migration failure needs a visible proof.** `app/src/main.jsx:46-51` currently gives a generic opening failure. An aborted-upgrade database test alone does not establish the requirement that the app tells the maker their copy was preserved.

**Suggestions**

- Extend the existing genuine-build Update walk, verify the new build marker, and explicitly accept the offer.
- Hold the first-copy response after database opening. Inspect the old records and drafts at DB 11, then release the response and verify intentional replacement.
- Add a distinctive first-maker record or edited body to the local fixture and assert its absence from the second device.
- Document multi-migration behavior, interrupted device lifts and recovery after successful migration but failed Worker upload.
- Reuse the dynamic route enumeration instead of maintaining a second handpicked route list.

**Risk assessment: HIGH.** This is the phase's strongest possible proof of preservation, but its present transition can run the wrong build or fail to distinguish two very different causes of data removal.

## 16-14

**Summary:** The human checkpoints correctly recognize the irreversible effect of first sign-in. The provisioning and export evidence needs strengthening before it can reliably authorize that effect.

**Strengths**

- `16-14-PLAN.md:88,107-130` places provisioning after approval and gives Export an explicit blocking checkpoint.
- The existing hosting test's exact configuration comparison at `app/tests/hosting-repo.test.js:38-45,89-98` is a useful safeguard against accidental configuration changes.
- Deferring schema application to the deploy process keeps the deployment order visible and reviewable.

**Concerns**

- **HIGH — An existing database is accepted by name alone.** `16-14-PLAN.md:130` permits binding an already existing database called `sprinkles`. The phase requires a fresh seed-backed central store. A matching name does not establish that it is empty, belongs to this phase's provisioning effort, or is suitable for its first migration.
- **HIGH — The export instructions promise the wrong filename.** `16-14-PLAN.md:90` says to expect a file named for today. `app/src/ui/Shell.jsx:428-430` always chooses `sprinkles-store.json`. Multiple exports can therefore be confusing or overwritten in the maker's chosen destination.
- **HIGH — The export gate does not account for separate storage contexts or drafts.** `app/src/ui/PrivacyPage.jsx:48-55` explicitly identifies the Home Screen installation and Safari tab as separate copies. `app/src/store/repository.js:430-434` and `app/src/store/db.js:58-62` establish that drafts are not exported. A device-level confirmation alone does not establish that every important copy has been preserved.
- **MEDIUM — The phone-width instruction may be impossible.** `app/src/styles/shell.css:1297-1303` removes the Export control below 724, and `app/src/ui/Shell.jsx:760-765` confirms that it is absent from More. The export checklist must distinguish a device with data from one whose UI cannot produce an export.
- **MEDIUM — The approved Export answer is not explicitly written to the record.** `16-14-PLAN.md:110-130` receives the answer, but Task 3's recording instructions enumerate provisioning values and omit the export row's resolution and date. The subsequent deployment checkpoint expects that evidence.

**Suggestions**

- Reuse an existing database only when prior provisioning evidence identifies it and its expected state is confirmed. Otherwise stop for resolution.
- Correct the filename and have Mark distinguish saved files by device and storage context.
- Identify Safari and Home Screen copies separately, and surface the existing exclusion of kept drafts in the pre-deploy checklist.
- Record the export row ID, resolved timestamp and outcome in `16-RECORD.md`; define an explicit disposition for any context that cannot be exported.
- Distinguish inability to inspect the account from confirmed absence of the required provisioning capability.

**Risk assessment: HIGH — release blocker.** A mistaken assumption here can cause the first deployed build to replace records that Mark reasonably believes he has already backed up.

## 16-15

**Summary:** A single phase-wide verification command is a good delivery mechanism. Its proposed result is currently stronger than the evidence it gathers, particularly for hosted API verification, production measurements, and the live upgrade experience.

**Strengths**

- The existing phase runner at `.planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh:83-111` establishes a good precedent for requiring both successful executions and explicit PASS evidence.
- The LAN sequence at `16-15-PLAN.md:72,90-94` correctly recognizes that a device must join before it can demonstrate the joined-but-behind state.
- Requiring one origin and port for the two LAN runs is appropriate because the browser's local copy is origin-specific.
- Recording the central schema version after deployment is meaningful operational evidence.

**Concerns**

- **HIGH — The inside-login check does not establish roadmap criterion 4.** `.planning/ROADMAP.md:292` calls for scripted evidence from outside and inside the login. `16-15-PLAN.md:92` instead asks Mark to visit `/api/state` manually and expect a data-version error. That demonstrates that an authenticated request reached the version check. The outside check at `app/scripts/deploy-checks.mjs:91-94` demonstrates the Access redirect. Neither result independently establishes a Worker refusal of an unverifiable sign-in in the hosted environment.
- **HIGH — The first hosted acceptance rows omit the existing-build transition.** `app/sw/sw.js:7-10` and `app/src/offline/newBuild.js:98-125` establish that previously visited devices can remain on the old build until Update is accepted. The rows at `16-15-PLAN.md:92` assume that opening the address immediately starts first copy.
- **HIGH — The phase can finish while key hosted evidence is outstanding.** `16-15-PLAN.md:124,135` resumes on deploy lines, then records A1, A3 and A5 as open. That is a valid UAT handoff, but it cannot itself establish all five roadmap success criteria.
- **MEDIUM — A1 has no actual measurement row.** `16-15-PLAN.md:92` lists seven device and operational rows, none measuring repeated seed-write accounting. The two queries at line 135 read the data version and maker count. Neither measures rows written on a repeat request.
- **MEDIUM — A5's median CPU figure is insufficient.** `16-RESEARCH.md:618` is specifically concerned about verification plus a roughly 255 KB first-copy response. A general Worker median can be dominated by inexpensive static-asset requests.
- **MEDIUM — The all-checks runner drops relevant earlier checks.** `15-check.sh:89-105` runs the `--pens` walk, policy conformance and additional library board specifications. The proposed list at `16-15-PLAN.md:88` omits those even though this phase changes boot, Update, the shell and shared layouts.
- **MEDIUM — The record assertions are largely existence checks.** `16-15-PLAN.md:120` verifies that the inside-check row exists in the file, not that it ran or reached its expected outcome.

**Suggestions**

- Define separate completion states for local verification, successful deployment, and hosted/device acceptance.
- Specify the evidence accepted for each part of criterion 4. Keep the distinction between Access, the deployed authenticated path and the local Worker refusal tests explicit; resolve any remaining difference from the roadmap wording before claiming completion.
- Add a hosted upgrade step from the currently installed Phase 15 build.
- Assign the seed accounting and first-copy CPU measurements explicit collection steps and success criteria, or identify them as deferred operational measurements without claiming they were established.
- Restore the relevant earlier regression checks and require actual PASS evidence from each.
- Treat a failed hosted first copy or post-migration upload as a defined recovery state rather than an ordinary failed checklist item.

**Risk assessment: HIGH — release blocker.** The proposed PASS line is useful for automated readiness, but it cannot currently support the full production acceptance claim.

## 16-16

**Summary:** The undated Reading layout is a straightforward, low-risk extension. The status item's second phrase needs a more careful accessibility and layout implementation, because the existing item is a flex container and the approved decision explicitly names the destination.

**Strengths**

- `app/src/ui/library/ReadingLayout.jsx:14-23` has one unconditional date paragraph, making the proposed undated variant a small, localized change.
- `app/src/ui/library/ReadingLayout.css:14-23` already separates title and date spacing, so an undated modifier can preserve the dated layout.
- `app/src/ui/library/BarStatusItem.jsx:26-39` forwards ordinary link attributes and already supplies `aria-current`; the existing component can support the required semantics.

**Concerns**

- **MEDIUM — The accessible-name assumption conflicts with an explicit approved decision.** `16-16-PLAN.md:78` opts to omit “This device” because it is missing from the board markup. `.planning/sketches/021-sync-in-the-bar/README.md:55,108` explicitly states that the link's name includes the page name and both phrases. The visual mockup's omission is not sufficient reason to drop that approved behavior.
- **MEDIUM — The proposed span can change the spacing being measured.** `app/src/ui/library/BarStatusItem.css:12-17` uses `inline-flex` and a gap. Placing the first phrase directly beside a separate second-phrase span creates another flex item and therefore another gap. The existing compound specimens in `app/src/ui/ComponentsActions.jsx:282-292` pass one text string.
- **MEDIUM — The library inventory does not exercise the new prop.** The output list at `16-16-PLAN.md:8-15` includes `ComponentsPieces.jsx` but not `ComponentsActions.jsx`, where the status specimens actually live. Existing compound-word specimens can remain visually correct while the new `second` implementation is unused.
- **MEDIUM — The board test cannot establish both engine claims.** `13-board-check.mjs:98,329` loads and launches only WebKit.
- **LOW — An unchanged consumer file is not proof of unchanged rendering.** `16-16-PLAN.md:104` uses a diff of `PrivacyPage.jsx` as evidence that shared Reading layout changes did not affect it. `app/src/ui/PrivacyPage.jsx:100-108` imports the changed layout and supplies a date.

**Suggestions**

- Follow the approved accessible-name wording and test the computed accessible name at both sides of the 983 breakpoint.
- Keep both phrases inside one text wrapper so the icon-to-text gap does not become a phrase-to-phrase gap.
- Add an actual second-phrase specimen to the actions inventory.
- Verify the dated consumer through visual conformance, alongside the new undated state.

**Risk assessment: MEDIUM.** The change is localized, but the proposed markup and spoken-name choices can produce a mismatch with the approved design.

## 16-17

**Summary:** The failure, retry and offline-readiness states are necessary and largely well specified. The remaining gaps concern what happens after the copy commits, whether the failure fixture really reaches its second page, and how the panel cooperates with the shell's existing Update and announcement machinery.

**Strengths**

- The board has a clear behavioral contract at `.planning/sketches/021-sync-in-the-bar/getting-your-copy.html:1303`: no count until records arrive, a full replacement, distinct failure and update states, and no announcement for every progress increment.
- `app/src/ui/library/StatePanel.jsx:13-22` already omits the count element when absent and exposes the heading ref necessary for focus changes.
- The D-10 variant and explicit tests at `16-17-PLAN.md:110-120` correctly distinguish having a local copy from having an offline-capable application.
- Testing two tabs and retry rather than only the successful single-tab flow is appropriate.

**Concerns**

- **HIGH — The required stopped-and-retry test may never reach page two.** `16-17-PLAN.md:87` expects a second-page failure, while the client definition at `16-09-PLAN.md:107` requests 200 records against the current 39-record seed. Without an explicit fixture configuration, the first request finishes the whole copy.
- **HIGH — The policy action conflicts with the outlet gate.** `16-17-PLAN.md:114` explicitly requires the panel to replace `/privacy` as well, while the Working and Stopped states offer a policy link. `app/src/ui/library/TextLink.jsx:54-56` implements normal router navigation. Test the link's destination, not merely its presence.
- **MEDIUM — The panel's Update press needs to share busy and refusal behavior with the bar.** The board at `getting-your-copy.html:1303` says either offer reads “Updating” when pressed. `app/src/ui/useNewBuild.js:14-29` stores busy and refusal state locally in the hook instance, and `app/src/ui/Shell.jsx:468-471` supplies the existing refusal notice.
- **MEDIUM — The polite region already has an owner.** `app/src/ui/Shell.jsx:581-592` uses the existing region for “Update ready.” A first-copy announcement arriving simultaneously with a build offer can overwrite or repeat the message unless precedence is defined.
- **MEDIUM — The commit/readiness boundary needs a failure test.** `16-09-PLAN.md:90,134` provides a bounded readiness wait, but `16-17-PLAN.md:87-120` does not require a case where readiness fails or stalls after the database transaction has succeeded.
- **MEDIUM — Reload between commit and Start is not covered.** `16-10-PLAN.md:108` considers an existing sync-state row sufficient to mount the normal app. The row is committed before Ready is displayed. A reload in that interval can skip the promised clear end entirely.

**Suggestions**

- Use a bounded-page fixture and verify request counts before asserting the retry flow.
- Test successful policy navigation during Working and Stopped, followed by return to the ongoing copy.
- Share the shell's Update controller and define live-region precedence for simultaneous state changes.
- Add a matrix covering readiness resolution, rejection, timeout, reload before Start and a second tab that completes first.
- Ensure that once replacement commits, no subsequent readiness failure results in “Nothing was changed on this device.”

**Risk assessment: HIGH.** The individual states are sensible, but several transitions can contradict what is actually stored or what the maker is told.

---

## Cross-plan assessment

**Recommendation: REVISE BEFORE EXECUTION.**

All **17 of 17 plans** were reviewed against the repository at `348bb83b`. The application source has no differences from the plans' `38c7c158` baseline. I also ran focused, read-only Node checks using the actual seed, store validator, Fetch headers and in-memory IndexedDB. The proposed Phase 16 implementation does not yet exist, so these findings distinguish verified current behavior from defects in the proposed execution contracts. No files were changed and no remote operations were performed.

The architectural direction is coherent: a central store behind a Worker, a local full copy, a single atomic replacement and an independently versioned record format. The primary risk is that the plans give several mechanisms more credit than their actual behavior warrants.

### 1. Requirement coverage

| Requirement | Assessment | Remaining gap |
|---|---|---|
| STORE-02 | Partial | Seed revision metadata, repeat-write behavior and first-state expectations disagree. |
| STORE-03 | Partial | Central non-deletion is addressed, but incomplete first-copy input can still cause unintended local removal. |
| STORE-04 | Partial | Version refusal cases conflict; ordinary saves cannot refresh the proposed waiting count. |
| STORE-06 | Partial | Upgrade proof, migration completion and recovery semantics need correction. |
| SIGN-02 | Partial | Local verification is planned; the hosted evidence does not establish the full stated criterion. |
| SIGN-03 | Substantially covered | Strengthen browser-level isolation evidence using distinguishable records. |
| SYNC-01 | Partial | Commit-to-Ready transitions, policy navigation and the existing-build upgrade remain unresolved. |
| SYNC-02 | Partial | Atomic replacement is well designed, but completeness and draft compatibility checks are insufficient. |
| POLICY-03 | Substantially covered | Remove the conflicting version choice and reconcile current-tense documentation. |

All nine requirements have implementation work assigned. None is completely omitted. The concern is **adequacy of proof and consistency of the planned mechanisms**, rather than missing requirement IDs.

### 2. Priority corrections

| Priority | Correction | Plans | Why it matters |
|---|---|---|---|
| **P0** | Validate a complete, self-contained copy before clearing local records | 03, 09 | Prevents a valid-looking partial response from replacing the maker's data. |
| **P0** | Apply the actual draft-fit rules during replacement | 03, 09 | Implements D-04 and prevents stale drafts from obstructing normal work. |
| **P0** | Make the migration gate verify the resulting schema before upload | 05, 15 | Prevents a cancelled or incomplete migration from being reported as successful. |
| **P0** | Make the export checkpoint accurate and storage-context aware | 14, 15 | Protects the only pre-replacement copies of existing work. |
| **P0** | Exercise the real installed-build upgrade and define recovery | 13, 15 | Ensures the application actually reaches the intended build and preserves old-shape data until replacement. |
| **P1** | Reconcile the version contract and remove the conflicting alternative | 01, 06, 07, 09 | Establishes one executable protocol. |
| **P1** | Complete the seed ledger, sequence and repeat-write contract | 07, 08 | Establishes safe additive seeding. |
| **P1** | Add a working post-save notification for the waiting count | 03, 11 | Makes the approved Update-needed experience work after real saves. |
| **P1** | Resolve policy navigation, Places behavior and shared Update state | 10, 11, 17 | Prevents the first-copy gate from trapping the maker or giving inconsistent feedback. |
| **P1** | Correct the existing test and browser-runner assumptions | 04, 06, 07, 12, 16 | Removes known execution blockers and false coverage claims. |
| **P2** | Tighten dependency reproducibility and documentation consistency | 01, 02, 13 | Reduces maintenance and execution ambiguity. |

### 3. Dependency and wave ordering

The declared dependency graph is broadly reasonable, but I would make five changes before execution.

| Current arrangement | Recommended adjustment |
|---|---|
| Six independent Wave 1 plans | Run the D16 drafting task first as required by `16-CONTEXT.md:59-63`, then permit independent local work while approval is outstanding. |
| Board runners assumed to support Chromium | Introduce one explicit owner for the shared runner enhancement before either library plan claims two-engine acceptance. |
| Worker test configuration before D1 binding | Make the binding, minimal migration and workerd setup one executable increment. |
| Independent Worker and client protocol implementations in Wave 3 | Establish the written protocol first, including version semantics, page completeness and error precedence. Have both implementations consume that agreement. |
| Deployment immediately followed by an open-ended UAT handoff | Separate deploy readiness, live operational verification, and completed maker acceptance as distinct outcomes. |

There is also an operational issue with parallelism: both library plans build and run browser checks in Wave 1, and both UI plans do so in Wave 6. Their scratch outputs are distinct, which is good. Any shared browser-runner changes need a single owner, and dependency installation in the main checkout should not overlap builds relying on that same dependency tree.

### 4. Minimum additional acceptance cases

The following cases would provide more confidence than additional source-string checks.

| Scenario | Required outcome |
|---|---|
| Final page contains fewer records than the advertised total | Replacement refused; old records, drafts and bases unchanged. |
| Duplicate version ID or duplicate Sheet code | Replacement refused before the transaction. |
| Missing recipe, parent version or referenced batch | Replacement refuses an internally inconsistent copy. |
| Amendment's version survives but its batch disappears | Draft removed according to the approved fit rule. |
| Two independent device stores and two tabs on one store | Independent devices each join; competing tabs apply exactly once. |
| Service-worker readiness rejects after commit | Local copy remains usable; no false unchanged-device message. |
| Reload after commit but before Ready or Start | Clear, deterministic continuation without repeating replacement. |
| Previously installed Phase 15 build receives Phase 16 | Real Update path runs; DB 10 records survive upgrade until the copy is deliberately applied. |
| Record saved while behind without a route change | Waiting count refreshes from the committed record. |
| Migration cancelled or incomplete | No Worker upload; no migration-success claim. |
| Migration succeeds but upload fails | Recorded, recoverable intermediate state. |
| Existing database discovered during provisioning | No unverified adoption of existing contents. |
| Policy link selected before first copy completes | Policy opens and the copy workflow remains recoverable. |
| Hosted acceptance after deployment | Recorded outcomes distinguish the Access gate, deployed API behavior and actual device usability. |

### 5. Scope and maintainability

There is no need to bring Phase 17's sending, clash resolution or full sync-status interface forward to fix these issues.

Several simplifications would improve the current plans:

- Reuse `sameRecord` rather than introducing a second canonical equality implementation.
- Reuse the route enumeration and genuine-build transition from the Phase 15 walk.
- Establish one protocol fixture and one browser-conformance runner capability instead of repeating assumptions across plans.
- Prefer behavioral assertions for preservation, cold-start operation and failed deployment over counts of matching source strings.
- Keep production measurements explicitly assigned to the phase that will collect them.

The plans contain a considerable amount of procedural detail. Some of that is justified by the cost of an irreversible storage transition, but it also creates maintenance overhead. Several of the identified contradictions occur because the same rule is independently specified in multiple plans.

## Overall risk assessment: HIGH

I would retain the proposed architecture and the majority of the wave structure, but require a focused revision pass before execution.

The most important distinction is between **an atomic replacement and a correct replacement**. The repository already provides a credible mechanism for making a storage transaction all-or-nothing. It does not currently provide the proposed guarantee that all the records received from the central store constitute a complete and coherent replacement. The direct validator experiments demonstrate that gap.

The other material weakness is the release proof: a successful bundle, a zero migration exit status and an outside-login redirect are each useful evidence, but they establish different things. The phase needs explicit evidence that the intended schema is active, the intended build is running, and the maker can actually complete the first-copy journey.

**The acceptance question I would use before authorizing the first deploy is this:** If the central store returns an incomplete but individually valid set of records, can the implementation prove that Mark's existing copy will remain intact?

Under the current plans, the answer is **no**.


---

## Claude Review (claude-fable-steered)

> Run with an added instruction not to inflate severity. Not comparable with the other reviewers on severity or volume.

# Phase 16 plan review (Fable)

Reviewer: Claude Fable 5.2, independent lane. Date: 2026-12-13. Repository at `348bb83b` (clean tree).

How this was done. I read the whole task file, then checked the plans' claims against the repository with read-only commands and two small probes kept outside the repo (`/private/tmp/claude-501/s/890711166224/scratchpad/fable-probe/`). The probes ran the real seed data through `validateStoreFile` and counted words in the seed text. Paths below are relative to the repository root. "Task file :N" means line N of the review prompt, where the plan or research text stands.

What I could not check is listed at the end. Severity follows the brief: HIGH only for a defect that would break the phase goal, lose data, break an existing guarantee or stop execution. I found none I would rate HIGH.

---

## 16-01

**Summary.** A documents-and-decisions plan: D16 is rewritten as settled, three rows go to Mark, and after his approval "provisional" leaves `PROJECT.md` and `.claude/CLAUDE.md`. The line references are accurate and the gates are checkable. The weak points are one row option the phase cannot absorb and a few records the sweep does not reach.

**Strengths**
- Line references hold: the table row is `product-requirements/03-decision-register.md:22`, the section `:429`, the prose `:30`, `:104`, `:417`. The register has 4 "Accepted as revised" and 2 anchored `**Supersedes:**` lines at HEAD, so the `-ge 5` and `-ge 3` gates measure this plan's own edit.
- `PROJECT.md` lines 86, 123, 131 and 146 are the four places that call D16 open or persistence provisional; `.claude/CLAUDE.md:17` is the Persistence bullet.
- The row check is a copy of a working tool: `15-row-check.mjs:71-81` already enforces the kind prefix and exactly one recommended option.
- The executor is told it cannot write to Mark's List and stops at a checkpoint, which matches how earlier phases worked.

**Concerns**
- **[LOW]** `decide-data-version-protocol` offers `file-number`, but D-03 already settled "its own number, separate from the database version and the build" (task file :340). Only `table-per-kind` triggers a replan. If Mark picks `file-number`, plans that hardcode 1 break: the shape pin `{1, 9, 6, 4}` (task file :2369), the 426 tests "for 0 and for 2 with dataVersion 1" (:2578), and the read-back "records that it reads 1" (:4107).
- **[LOW]** Records outside the plan still describe D16 as it was: `product-requirements/README.md:9` ("D01–D16 retain their original accepta...") and `.planning/STATE.md:193` ("D16 stays open"). Plan 16-15's POLICY-03 sweep covers the register, `PROJECT.md`, `.claude/CLAUDE.md` and `PRODUCT.md` only. `PRODUCT.md:119` is handed to Sid with no plan owning it, yet 16-15 cannot pass without it.
- **[LOW]** Five other wave-1 plans build the settled shape (database 11, the replace, the deploy) while the look row is still open. D-06 gates only central writes, so this is allowed, but a change from Mark to any of the eight points reworks landed code.

**Suggestions**
- Drop `file-number` from the row, or say on the row and in Task 3 that it stops the phase for a replan, as `table-per-kind` does.
- Add `product-requirements/README.md:9` to Task 1 and to the sweep; give the `PRODUCT.md` step an owner and a row.

**Risk Assessment: LOW.** No code; the one-way parts wait on Mark's own answers.

---

## 16-02

**Summary.** Pins `jose` 6.2.18 and `@cloudflare/vitest-plugin` 1.10.0 behind a human check, with a lockfile-only install and a scratch proof. The method is careful and the research claims hold up against the registry and the lockfile.

**Strengths**
- Verified against the registry: plugin 1.10.0 depends on `miniflare 5.20261127.0-beta` and `esbuild 0.28.2`, exactly the versions already locked at `node_modules/miniflare` and `node_modules/esbuild` in `app/package-lock.json`, so no second miniflare or workerd arrives. Its only peer is `vitest ^4.1.0 || ^5.0.0`.
- The "nothing moved" check compares every locked version with the base commit, which catches silent upgrades.
- `--package-lock-only` keeps the task identical in a worktree.

**Concerns**
- **[LOW]** The human check and the install-script check cover only the two named packages. The plugin also brings `zod` and `cjs-module-lexer`, both absent from `app/package-lock.json` at HEAD. Task 3 then runs `npm install --no-save` in the main checkout with scripts enabled (task file :1562). The plugin lists no `wrangler` peer, so the stop rule about wrangler 4.169.0 (:1538) tests nothing.

**Suggestions**
- In Task 2 list the lockfile entries added and fail if any carries `hasInstallScript`; add `--ignore-scripts` to Task 3 (the workerd and esbuild binaries are already installed).

**Risk Assessment: LOW.**

---

## 16-03

**Summary.** The device side of the replace: database 11, `applyFirstCopy`, the drafts rule, the waiting count and the old-shape proof. It is the plan that deletes device records, and its design (one transaction, outside the upgrade, guarded by `syncState`) is sound. I traced the drafts rule against `draft.js` and it holds.

**Strengths**
- The two pinned tests are named correctly: `app/tests/db-upgrade-10.test.js:118` (`expect(DB_VERSION).toBe(10)`) is the only `toBe(10)` in that file, and `ALL_STORES` is at `app/src/store/db.test.js:36`.
- The static ratchet reads `db.js` only (`app/src/store/db.test.js:519-527`), so keeping the clears in `repository.js` is necessary, not just tidy. The behavioural ratchet (`:432-480`) keeps covering a version-10 profile.
- A kept amend draft whose device-only batch vanished cannot dangle: `draftMatchesVersion` requires `batches.find(... amendingBatchId)` (`app/src/domain/draft.js:333-334`) and the page deletes a draft that fails.
- `draftMatchesCreate(record)` takes the record alone (`app/src/domain/draft.js:535`), so the pure `draftsKeptAtFirstCopy(drafts, copyVersionIds)` can call it with nothing else.
- My probe showed all 39 seed records survive a JSON round trip unchanged, so a just-copied record equals its base and the count starts at 0.

**Concerns**
- **[LOW]** The prohibition "No module but repository.js imports idb" is wrong. `app/src/store/db.js:1` is the importer and `app/src/store/library.test.js:262` enforces "only store/db.js imports idb". An executor following the words would move the import.
- **[LOW]** The new `.clear(` calls sit outside every ratchet. Nothing fails if a later edit adds a clear elsewhere in `repository.js`.
- **[LOW]** `waitingCount()` reads every record and every base and deep-compares them on each call, and each `syncMeta` row keeps a second full copy of its record (about 255 KB for the seed, by my probe). The plan gives no change signal for when to recount; see 16-11.

**Suggestions**
- Reword the prohibition to "no module but `db.js` imports idb".
- Add a static test that `.clear(` appears in `repository.js` only inside `applyFirstCopy`.
- Have `applyFirstCopy` refuse a copy with no versions, so a caller bug cannot empty a device and mark it joined.

**Risk Assessment: MEDIUM.** The design is right; the risk is that this is the one destructive write and its safety also depends on what 16-09 checks before calling it.

---

## 16-04

**Summary.** Adds the Bar list to the library and holds it to its board. Decision 45 is recorded as approved, the board carries the CSS, and the scan rules allow what the plan builds.

**Strengths**
- Decision 45's approval is on record at `.planning/sketches/018-control-library/README.md:107`.
- A react-router link inside the library is allowed: the new-file rules skip `ui/library/` (`app/src/ui/tabindex-scan.test.js:219-221`), and `TextLink.jsx:18,54` and `BarStatusItem.jsx:18,29` already import `Link as RouterLink` the same way.
- The board holds the rules to copy (`round-4-bar-list.html:1296-1305`), including `.sc-baritem`, which no library stylesheet defines yet.
- `--complete` is per spec (`13-board-check.mjs:590-637`), so running two specs does not fail on other boards' cells.

**Concerns**
- **[LOW]** Plan 16-02 says `npm --prefix app` "has hung in linked worktrees" (task file :1540), yet this plan's verify, and those of 16-07, 16-10, 16-11, 16-12, 16-13, 16-16 and 16-17, run `npm --prefix app run build` in the executor's worktree.
- **[LOW]** The row icons are "the shell's own drawings, copied from the board", a second copy of the icons `Shell.jsx` draws at `:632-644`. Nothing holds the two equal.

**Suggestions**
- Use `(cd app && npm run build -- --outDir ...)` in every verify.
- Note in the BarList header that the icons mirror the shell's, or import one source when 16-12 wires it.

**Risk Assessment: LOW.**

---

## 16-05

**Summary.** Teaches the deploy to stage a many-file Worker, prove it bundles, apply migrations before upload, refuse an unprovisioned config and check `/api` from outside, and adds an allow-listed wrangler runner. I checked every line reference against `deploy.mjs` and `deploy-checks.mjs`; they are accurate and the mechanics fit the existing code.

**Strengths**
- The symlink needs the list change the plan specifies: `listFiles` uses `entry.isDirectory()` (`app/scripts/deploy.mjs:54-62`), which is false for a link, so without "list skips symbolic links" the digest would try to read a directory.
- STAGE today names exactly two files (`app/scripts/deploy.mjs:213-216`), so the folder Worker really cannot ship without this plan.
- A Worker's own JSON 403 at `/api/state` already fails the outside check: a `main` target passes only on a redirect to the team host (`app/scripts/deploy-checks.mjs:91-94`).
- BUNDLE before SECRETS means an unresolvable import ends the run before the Keychain is read or D1 is touched.
- The config gate lands in wave 1, the same wave as database 11, so main cannot ship a half-built phase.

**Concerns**
- **[LOW]** `cf.mjs` allows "one SELECT or PRAGMA" and claims no write. A PRAGMA can change state (`PRAGMA name = value`, `PRAGMA optimize`).
- **[LOW]** MIGRATE runs through `d.spawn`, which is `stdio: 'inherit'` (`app/scripts/deploy.mjs:49-52`). Whether wrangler prompts depends on whether the caller's stdin is a terminal (A10), and that is first learned during the real deploy.
- **[LOW]** `deploy-bundle.test.mjs` spawns the real wrangler three or more times inside the default suite, so every `npm test` and every deploy's tests gate (`app/scripts/deploy.mjs:203-205`) pays for it.
- **[LOW]** The config gate "applies in placeholder mode too". From this plan until 16-14, neither the app nor the fixed placeholder page (`app/scripts/deploy.mjs:131-135`) can be deployed, so the live site cannot take a fix for nine waves. The plan says so; the cost is worth Mark knowing.

**Suggestions**
- Allow only named read-only PRAGMAs (`table_info`, `table_list`, `index_list`) and refuse any `=`.
- Spawn MIGRATE with stdin ignored or `CI=1`, so "unattended" is by construction.
- Put the real-bundle test in its own Vitest project or behind an environment flag the deploy sets.
- Let placeholder mode skip the D1 and AUD parts of the gate.

**Risk Assessment: LOW to MEDIUM.** Well designed; what remains can only be measured on the first real deploy.

---

## 16-06

**Summary.** Splits Vitest into two projects, writes migration 0001, binds D1 and the Access vars, and puts the data version in both builds. The choice of test runtime is surfaced as its own step, as the working agreement asks.

**Strengths**
- `app/vitest.config.js` is a flat ten-line config with no plugin and no setup file, so nothing is lost by moving to inline projects.
- `app/wrangler.jsonc` is plain JSON with no comment (10 lines), so the hosting test's `JSON.parse` keeps working.
- The "extra vars key" check-bites test (`app/tests/hosting-repo.test.js:143-145`) still bites once `vars` joins the expected config.
- The plugin reads the wrangler config without requiring the assets folder to exist (`validateDirectoryExistence: false` at `app/node_modules/wrangler/wrangler-dist/cli.js:73377`), so a worktree without `dist` still starts.
- Recording the passed-test count before and after is a real guard against losing tests in the split.

**Concerns**
- **[LOW]** `index.workers.test.js` asserts "GET / answers from ASSETS", but the binding points at `./dist` (`app/wrangler.jsonc:9`), which is untracked (`app/.gitignore:11`). The main checkout holds a hand-made build there (it contains `index 2.html`); a worktree holds none. The test's result depends on the machine.
- **[LOW]** The migration writes `data_version` as a literal, a third copy of the number. The parity test covers the two JS modules only, and `schema.workers.test.js` checks that the row exists, not that it equals `DATA_VERSION`. A mismatch answers 503 to every request.
- **[LOW]** The shape pin watches three numbers, not shapes. `VERSION_SCHEMA_VERSION` also exists as a private duplicate at `app/src/domain/newRecipe.js:27`, which the pin (reading `app/src/data/olive-oil.js:14`) does not see.

**Suggestions**
- Give the Worker test a fixture assets folder or a fake `ASSETS`.
- Assert in workerd that `central_meta.data_version === String(DATA_VERSION)` after the migrations.
- Have the pin's failure message name `newRecipe.js:27`, or export one constant.

**Risk Assessment: LOW to MEDIUM.** The plugin and its `cloudflareTest` export are not installed here, so the research's scratch run is the only evidence that the config works.

---

## 16-07

**Summary.** The API's spine: the Worker verifies the Access assertion itself, checks the data version, and answers `/api/state`. The refusal order (403, 400, 426, 405, 503, 404) leaks nothing before sign-in and the tests are specified case by case.

**Strengths**
- Routing is a deny-list on both sides (`app/worker/index.js:28`, `app/sw/routes.js:10`), so `/api` never becomes an app page and the service worker never intercepts it: `app/sw/sw.js:27-31` registers one navigation route and nothing else.
- The parity sweep in `app/sw/routes.test.js:77-127` still passes with a 403, since it asserts only "the Worker answers the app page exactly when `isAppRoute` is true".
- Header only, never the cookie; RS256 only; issuer, audience, `exp` and `iat` required; a service token (no email) refused.
- The Phase 15 walk's scratch site really does copy `index.js` alone today (`15-offline-walk.mjs:136-142`), so the walk change is needed.

**Concerns**
- **[LOW]** An existing test must change, and the plan says "add". `app/worker/index.test.js:98` expects 404 for `/api/x` and `/api`; after Task 1 they answer 403. Task 1's verify runs only `--project worker`, so the break first shows in Task 3. The comments "The Worker is one file with no import" (`app/sw/routes.js:6`, `app/sw/routes.test.js:74`) go stale, and `routes.test.js` is not in `files_modified`.
- **[LOW]** The maker is found by "INSERT ... ON CONFLICT DO NOTHING, then SELECT" on every verified request, so each app open sends a write statement that changes nothing. The seed path was designed to send no write on a repeat because production accounting of no-op writes is unknown (A1).

**Suggestions**
- Say "change the 404 test at `index.test.js:98` to 403" and run the app project in Task 1's verify.
- SELECT the maker first and INSERT only when absent; keep ON CONFLICT for the race.

**Risk Assessment: MEDIUM.** The code is well specified. The open risk is A3 (Access sending the header to this Worker), which no local test can show.

---

## 16-08

**Summary.** The Worker seeds each maker once and serves the copy in pages. Seeding on the server is the right way to meet "three devices in any order". The seed write itself is specified less exactly than the research's verified pattern, and one scan will fail on its own generated file.

**Strengths**
- My probe confirms the numbers: 8 recipes, 19 versions, 12 batches, 39 in all, no id shared across tables, 255,192 bytes of JSON, the largest record 11,333 bytes (well under D1's per-row limit).
- Seed ids are literals in `app/src/data/`, so two generations give the same ids.
- The contract test holds the real Worker to the same written protocol the fake is held to.
- "Read `seed_rev` first, send nothing when equal" makes a repeat cheap by construction.

**Concerns**
- **[MEDIUM]** D-02's "only what is new" is under-specified. The research's verified pattern carries `addedIn` on each record, binds it per record (`?7 > m.seed_rev`) and advances `seq` by `fresh.length` (task file :849-859). The plan drops `addedIn` from `SEED_RECORDS` (`{ tbl, id, body }`, :2743), takes `seq` "from m.seq plus the record's place", and does not say what the UPDATE sets `seq` to. Run literally at rev 2 with 40 records, the new record gets `seq = 39 + 40`, not "the next seq" that Task 2's test demands (:2769). Worse, if the counter advances by 1 while the row sits at 79, a later write reuses 79, and a `seq` cursor can skip a record at a page edge. The executor is left to invent a mechanism for stored state the plan itself rates costly to change.
- **[LOW]** The scan "every SQL string literal that names records also names maker_id" runs over every non-test file under `app/worker`, which includes `seed.generated.js`. The seed text holds the word "records" 13 times with no `maker_id` (my probe), from the note at `app/src/data/library.js:227` ("Ice Ed records a negative PAC...").
- **[LOW]** Plan 16-07's test expects a new maker's `/api/state` to answer "seq 0, total 0" (task file :2524). Once `ensureSeeded` runs "on every verified request" it answers 39 and 39. `api.workers.test.js` is not in this plan's `files_modified`.
- **[LOW]** The flagged assumption "39 seed records fit the free plan's 50 queries ... above about 45 needs chunking" contradicts the research: a `db.batch()` counts as one query (task file :652, :848). The plan would write the wrong limit into a test comment.

**Suggestions**
- Keep the research's shape: `addedIn` on each record, a per-record guard, `seq` numbered over the new records only, and the UPDATE adding their count. State it in the action.
- Scope the SQL scan to statements (`FROM records`, `INTO records`, `UPDATE records`) or to files other than `seed.generated.js`.
- Add `api.workers.test.js` to `files_modified` and say what its first-request numbers become.

**Risk Assessment: MEDIUM.** The tests would probably catch the `seq` problem, but the plan should not leave a one-way mechanism to be discovered in execution.

---

## 16-09

**Summary.** The device's one network module, the first-copy run and the rewritten no-network gate. Validate-everything-then-apply-once is the right shape. Two of its guards are weaker than the plan says.

**Strengths**
- `validateStoreFile` takes exactly what the plan builds: `app: 'sprinkles'`, `schemaVersion`, the three record arrays and the five reference tables (`app/src/store/transfer.js:686-733`). My probe ran the 39 seed records through it with the catalog tables and it passed.
- `redirect: 'manual'` with `opaqueredirect` read as "sign-in ran out" matches what Phase 15 saw on the real iPad (`15-10-SUMMARY.md:98`).
- One written contract, tested on both sides, removes the usual drift between a fake and the server.
- A second tab's `applied: false` ends Ready, so two tabs cannot double-apply.

**Concerns**
- **[MEDIUM]** The rewritten network gate does not bind the plan's own pattern. The gate matches direct calls only: `/\bfetch\s*\(|.../` (`app/tests/hosting-repo.test.js:49-51`). The client takes `fetchFn` and calls through it, and plan 16-10 passes "the global fetch" from a UI file (task file :3160). A call written `fetchFn(url)` is invisible to the rule "every fetch call's first argument starts /api/", and a bare `fetch` reference in any other file passes the rule "only client.js". The four planted breaches all use direct `fetch(`, so they pass while the real call sites go unchecked. POLICY-02 is then held by convention, not by the gate.
- **[MEDIUM]** The check before the destructive replace is shape-only and has no completeness test. `validateStoreFile` does not look across records. My probe gave `ok: true` for a version whose `recipeId` names no recipe, a batch whose `versionId` names no version, and two versions sharing a Sheet code. Import refuses those in separate gates (`app/src/store/transfer.js:827` onward). `runFirstCopy` also stops when `next` is false without requiring `received === total`. Phase 16's central copy holds only the seed, so nothing bad can arrive yet, but T-16-20 claims more than is built, and Phase 17 inherits this path once devices write.
- **[LOW]** The client always asks for `limit` 200, so the whole 255 KB copy is one response. Page size is the lever the research names for the 10 ms CPU limit (A5, task file :1104), and it is fixed in the client, so moving it needs a new build on every device.

**Suggestions**
- Gate on the identifier: no `fetch` token outside `client.js` (calls or references), and in `client.js` check the argument of `fetchFn(` calls too. Let `client.js` own the default so no UI file names `fetch`.
- Before `applyFirstCopy`, require `received === total`, unique `tbl:id`, every version's recipe and every batch's version present, and unique Sheet codes. A pure function with tests is enough.
- Use a smaller page (50) so the count moves and CPU has slack.

**Risk Assessment: MEDIUM.**

---

## 16-10

**Summary.** The panel from a fresh device to Start, the shell's reduced bar, the dev entry and the joins that keep earlier tools running. The build follows the approved board. The concerns are about what the board's rule means for devices that already hold a copy, and about the tools and workflows the gate cuts off.

**Strengths**
- A new route needs no routing change: both route lists are deny-lists, and the Worker's route sweep reads `router.jsx` itself (`app/worker/index.test.js:148-160`).
- The local seed cannot overwrite a copy: `seedIfEmpty` returns when any version exists (`app/src/store/seed.js:42-46`), and a copied store always has versions.
- New ids come from `freshId()` (`app/src/ui/NotebookPlace.jsx:136-137`), so a surviving create draft cannot collide with a seed id.
- Landing the panel and the tool joins in one plan avoids a red board check between plans.
- The dev entry calls the production `handleApi`, so local walks exercise the real pipeline.

**Concerns**
- **[MEDIUM]** A device that already holds recipes is locked out of them until a copy succeeds. The panel replaces every route and the bar drops Export. A new build takes over on the next open once every tab has closed, with no press (`app/sw/sw.js:7-9`). If that open is offline, or the copy fails for any reason, every address shows "Couldn't finish", where Phase 15 promised every route opens with no connection (task file :72). The board approves the panel in the page's place; it does not address a device that had a working copy a moment before. This is a decision for Mark, not something the executor should settle.
- **[MEDIUM]** `npm run dev` and `vite preview` have no `/api`, so after this plan any profile that has not joined sits at "Couldn't finish". The research named this (Pitfall 4, task file :1007-1009) and recommended a bypass under `import.meta.env.DEV`, the one env read the hosting test allows (`app/tests/hosting-repo.test.js:55-60`). No plan builds it or says what replaces the dev server.
- **[LOW]** `15-policy-conform.mjs` is not patched. It serves the build statically with service workers blocked and lets app-origin requests through (`:561-574`, `:1058`), so it will meet the panel at `/privacy`. `15-check.sh:100` runs it today; nothing in Phase 16 re-proves the policy page.
- **[LOW]** `worker-dev/wrangler.jsonc` is to carry "the assets block as the production config's", which is `./dist` (`app/wrangler.jsonc:9`). From `app/worker-dev/` that path does not exist; the plan writes `../worker/migrations` for the migrations but not `../dist` for the assets.
- **[LOW]** "The existing Shell tests pass unchanged" forces `useFirstCopy` to answer "joined" when no provider is mounted, because `Shell.test.jsx:16,26-27` renders the shell with `renderToStaticMarkup` and no provider. A missing provider in the real app would then skip the first copy silently.
- **[LOW]** The pens walk builds its own contexts (`15-offline-walk.mjs:761`, `:829-850`). This plan's verify runs the plain and `--update` walks only, so whether the pens walk joins correctly is not shown here.

**Suggestions**
- Put the existing-device case to Mark as a decide row before this plan runs: keep the device usable from its own copy until the first copy succeeds, or accept the lock-out and say so in the deploy note.
- Add the DEV bypass, or state that development now runs through the dev entry and give the command.
- Patch `15-policy-conform.mjs` with `routeApi` and `joinDevice` as the board check gets.
- Write `../dist` in the dev config; make the missing-provider case throw in the browser and default only in tests.

**Risk Assessment: MEDIUM.**

---

## 16-11

**Summary.** The behind state: a check on open, the status item in the bar, the This device page, and Export still working. The surfaces follow the board and STORE-04's Export claim gets a real test. The waiting count's refresh has no mechanism behind it.

**Strengths**
- Line references hold: `showUpdate` at `app/src/ui/Shell.jsx:293`, the Update button at `:627`, `handleExport` at `:424-435` with `anchor.download = 'sprinkles-store.json'` at `:430`, the route table from `app/src/router.jsx:144`.
- Any failure other than 426 changes nothing on screen, so an offline or signed-out open stays quiet for a joined device.
- The Export test records each request's method and path, which is the right proof that a behind device sends nothing.

**Concerns**
- **[MEDIUM]** The count is to be "refreshed when the store revision changes", but the only such signal is `storeRevision` in the shell (`app/src/ui/Shell.jsx:255`), which rises only after a successful import (`:576`; `app/src/ui/PrintSheet.jsx:22` says the same). A Save of a version or batch goes straight to the repository and moves nothing. The behaviour "after a version is saved through the repository, it reads Update needed · 1 waiting" cannot pass on the named mechanism. The executor must invent a store-change signal, which is a state-management choice the working agreement says to surface.
- **[LOW]** "Update needed." is to be said through the polite region, which today holds one expression for "Update ready." (`app/src/ui/Shell.jsx:590-592`). A behind device is usually also offered an update, so two lines compete for one region and the plan sets no order. The Phase 15 walk asserts the region's exact text (`15-offline-walk.mjs:382`).

**Suggestions**
- Choose the signal in the plan: a small subscribe on the repository that fires after each committed write, or a recount on route change plus after each Save. Name it and test it.
- State which line wins when both are true, and add that case to the tests.

**Risk Assessment: MEDIUM.**

---

## 16-12

**Summary.** Folds Search, Import and Export into Tools from 724 to 1099 using the library Bar list. Scope is tight and the closing rules are listed one by one.

**Strengths**
- `useBelow724` at `app/src/ui/useBelowDesktop.js:41-52` is a clean pattern to copy, guarded for node tests.
- The cited CSS anchors exist: the 1099.98 block at `app/src/styles/shell.css:784`, `.shell__import-errors` at `:220`.
- The behind device's Export from the Tools list is tested again here, so STORE-04 holds at the iPad's portrait width too.

**Concerns**
- **[LOW]** `app/src/styles/shell.test.js:161` pins "exactly six @media blocks" in `shell.css`. Adding rules "for the tools at these widths" in a new block fails it, and the test file is not in `files_modified`.
- **[LOW]** Import "opens the hidden file input after the list closes". Today the picker opens synchronously inside the click (`app/src/ui/Shell.jsx:483-507`, the `click()` at `:506`), which is what keeps the user's activation in WebKit. If "after the list closes" becomes an effect or a timer, the iPad may refuse the picker. jsdom cannot show this, and neither the conformance script nor the portrait device row presses Import.

**Suggestions**
- Say that the close and the `click()` happen in the same handler; add a Playwright WebKit `filechooser` check at 1024 and one Import step to the portrait row.
- Name `shell.test.js` in `files_modified`, or say the rules go into the existing blocks.

**Risk Assessment: LOW to MEDIUM.**

---

## 16-13

**Summary.** The WebKit walk of the first copy, including a profile made by the previous build, plus the written update pattern. This is the plan that tries the storage change on a copy in the old shape in the engine the iPad runs, which criterion 5 asks for.

**Strengths**
- The base commit `38c7c158` exists and `app/` has not changed since, so "the previous build" is the build now live.
- `startServer`, `freePort`, `check` and `tally` are already exported from `15-offline-walk.mjs` (`:100-136`).
- The old-profile mode covers a kept plan draft, a device-only record and the reference tables in one pass.
- `.planning/codebase/CONVENTIONS.md` exists, so the mirror-by-hand step has a source.

**Concerns**
- **[LOW]** `--old-profile` says "serve the new build at the same origin ...; reload". The old build's service worker keeps serving until the new one is taken: there is no `skipWaiting` at install, only on a posted message (`app/sw/sw.js:7-9`, `:34`). One reload shows the old build, still at database 10. The walk has to take Update as the `--update` mode does.
- **[LOW]** The new Conventions bullet leaves the existing one in place: device UAT "is served from `npm --prefix app run build && npm --prefix app run preview -- --host`" (`.claude/CLAUDE.md:47`, `.planning/codebase/CONVENTIONS.md:10`). After 16-10 that command cannot get a device past the panel.

**Suggestions**
- Write the Update step into the `--old-profile` action (nudge, wait for the offer, press, wait for the reload).
- Amend the device-UAT bullet in the same task to name the dev entry.

**Risk Assessment: LOW to MEDIUM.**

---

## 16-14

**Summary.** Provisioning after approval: probe the token, collect the AUD tag and the export confirmation, create the remote database, write the real values. The ordering is right (nothing before the D16 approval; no migration here). The export row is the only guard on the phase's one data-losing act and it is too loose.

**Strengths**
- Probing before asking Mark for a token change avoids a needless dashboard task.
- Leaving the migration to the deploy keeps the first remote write inside an announced deploy.
- The verify refuses the placeholder id and the all-zero AUD by pattern.

**Concerns**
- **[MEDIUM]** `check-export-before-copy` asks Mark to export "on each device that holds recipes" and reply Done. Storage is per browser and per Home Screen app, as the policy page itself says (`app/src/ui/PrivacyPage.jsx:48`, `:60`), and below 724 the bar has no Export (`app/src/ui/Shell.jsx:765`). The replace then starts by itself when the new build first opens (`app/sw/sw.js:7-9`), with no prompt, by decision 4. A copy Mark did not think of is replaced without warning. How much is at stake depends on what his devices hold, which I cannot see.
- **[LOW]** The row's "Expect: a file named for today" is wrong. Export always names the file `sprinkles-store.json` (`app/src/ui/Shell.jsx:430`), as plan 16-15's own row says.

**Suggestions**
- List the copies on the row, one step each: the Mac's browser, the iPad's Safari tab, the iPad's Home Screen app, the iPhone (say that it has no Export and what to do).
- Correct the Expect line, and walk the row in WebKit before handing it over, as 16-15 does for its rows.

**Risk Assessment: MEDIUM.**

---

## 16-15

**Summary.** One script for every check, the first deploy of the data API, and the device rows. Rows are walked in WebKit first and the LAN rows get a server that stays up. The gap is the order of the first production measurements against a step that cannot be undone.

**Strengths**
- `check-api-inside` is a sound test of A3: a 400 naming the data version can only come from a request that passed the Worker's own sign-in check.
- Two LAN rows in order (join, then behind) reflect that a device must join before it can be behind.
- PHASE16 PASS has no exceptions, and the verify reads the script's last line.

**Concerns**
- **[MEDIUM]** A3 (Access sends the assertion), the AUD value and A5 (CPU) are first measured after the deploy, and the first row, `check-first-copy-mac`, joins a device before `check-api-inside` runs. If the API path fails in production, every device that takes the new build sits at "Couldn't finish", and it cannot go back: a device at database 11 cannot be opened by the old build, as plan 16-03 itself records (task file :1721). The service worker gives a safe window, since the new build waits for a press or for every tab to close, and `/api/state` can be opened in a signed-in browser without activating it. The plan does not use that window.
- **[LOW]** PHASE16 PASS needs `PRODUCT.md` edited by Sid, a step no plan owns; it is a precondition here and a note in 16-01's output.
- **[LOW]** `16-check.sh` runs less than `15-check.sh` did: no pens walk (`15-check.sh:89`), no `13-board-sheet.mjs` or `15-board-library.mjs` in the board step (`:103-104`), no policy conformance (`:100`). Phase 16 changes `BarButton`, `BarStatusItem` and `ReadingLayout`, whose specimens those specs hold.
- **[LOW]** `check-worker-cpu` reads the median. The limit bites on the heaviest request (a first copy), so the median can pass while first copies fail.

**Suggestions**
- Order the rows: after DEPLOY PASS, run `check-api-inside` first and tell Mark to press nothing until it passes. Write what happens if it fails (fix forward; devices not yet updated keep working).
- Add the dropped steps to `16-check.sh`, or record why each is left out.
- Read the P99 and the count of exceeded-CPU errors.

**Risk Assessment: MEDIUM.** The launch is a single step with no way back on a device.

---

## 16-16

**Summary.** Two small library changes: a Reading layout with no date and the status item's second phrase. Both are approved and small.

**Strengths**
- Decision 44's approval is on record (`.planning/sketches/018-control-library/README.md:99`).
- The change is exactly one line of markup today: `<p className="sc-date">{date}</p>` renders always (`app/src/ui/library/ReadingLayout.jsx:21`).
- Hiding the second phrase with the clip pattern keeps it in the accessible name, which a `display: none` would not.

**Concerns**
- **[LOW]** The undated branch has no unit test. ReadingLayout's tests live in `app/src/ui/library/pieces.test.jsx:374-430`, which plan 16-04 edits in the same wave and this plan does not list.
- **[LOW]** "The privacy page is unchanged" is shown by an empty diff of `PrivacyPage.jsx`, but the change is in `ReadingLayout.jsx` and its CSS, which the privacy page renders through. The Phase 15 policy conformance can still run in wave 1 and is skipped; after 16-10 it cannot run (see 16-10).

**Suggestions**
- Add a `ReadingLayout.test.jsx` for both branches.
- Run `15-policy-conform.mjs --selftest` in this plan's verify while it still works.

**Risk Assessment: LOW.**

---

## 16-17

**Summary.** Completes the panel: Stopped, Too old, D-10's Ready, focus, the spoken lines and two tabs, each held to the board. The D-10 test is concrete. Two things are missing: what a device does when the sign-in has run out, and where the spoken lines live.

**Strengths**
- D-10 gets a real jsdom test with a mutation guard.
- Too old offers Update only when a build is waiting, reusing `useNewBuild` (`app/src/ui/Shell.jsx:292`).
- Try again restarts from the first page and relies on the single all-or-nothing apply.

**Concerns**
- **[MEDIUM]** A sign-in that has run out ends as "Couldn't finish ... Check the connection, then try again", and Try again can never succeed. The client names the case (`signedOut`), but the panel has one Stopped state. A reload does not reach the login, because every app-route navigation is answered from the precache (`app/sw/sw.js:27-31`); Phase 15 saw exactly this on the iPad (`15-10-SUMMARY.md:98`), and that a build can wait across the session's end (`:48`). "Sign in again" is Phase 17's. A Home Screen app has no address bar to reach the login another way. The window is narrow (a build installed before a one-month session ends, taken after) but the device is then stuck with wrong advice.
- **[MEDIUM]** The lines are to be said "through the shell's polite region", which is one element in `Shell.jsx` (`:590-592`). This plan's `files_modified` has no `Shell.jsx`, and plan 16-11 edits `Shell.jsx` in the same wave for its own line. Either this executor edits an undeclared file beside 16-11's, or it adds a second region that the Phase 15 tools do not read (`15-offline-walk.mjs:328`). No order is set among "Update ready.", "Update needed." and the panel's lines.
- **[LOW]** The panel's "Privacy and network policy" link leads nowhere: Task 2 requires "the panel stands in the Outlet's place at /, /notebook and /privacy alike" (task file :4439), so following the link shows the same panel. The policy cannot be read in the app at the moment it makes its first requests.

**Suggestions**
- Until Phase 17, give `signedOut` its own handling within the board's words, or raise it to Sid: at least one action that makes a real navigation to the login (a non-app path such as `/api/state`) and comes back.
- Decide the region's owner: have 16-10 put the region's text in the first-copy context and let Shell read it, so this plan edits only `FirstCopyPanel.jsx`; or move 16-17 a wave after 16-11.
- Exempt `/privacy` from the panel, or ask Sid whether the link should open the policy inside the panel.

**Risk Assessment: MEDIUM.**

---

## Cross-plan assessment

**Does the set reach the phase goal?** Yes, with the gaps below closed. Each success criterion has an owner: D16 first (16-01, enforced again by 16-14's precondition); the first copy with a clear end and an offline reopen (16-03, 16-09, 16-10, 16-17, 16-13); the seed once in any order and no removal (16-08); refusal without a verified sign-in and a second identity (16-07, 16-08, 16-13); behind, Export, the update pattern and the old-shape trial (16-11, 16-12, 16-13). The test ladder (node, a protocol-true fake, workerd, WebKit walks) is the strongest part of the design.

**Dependencies and waves.** The declared order is consistent. Three places need attention:
- Wave 6: 16-11 edits `Shell.jsx`, and 16-17 must also touch it for the spoken lines but does not list it.
- Wave 1: 16-04 lists `pieces.test.jsx`, which is also where 16-16's ReadingLayout tests live.
- Wave 4: 16-08 changes what 16-07's `api.workers.test.js` asserts without listing that file.

**The themes that matter most**
1. *The replace is guarded by a row, not by the app.* The copy starts by itself when the new build opens, the validation before it is shape-only, and the export row counts devices rather than copies (16-09, 16-14). Each piece is defensible; together they leave little margin.
2. *A device that has not joined is locked out.* Offline, signed out, or after a failed first deploy, an existing device shows only "Couldn't finish" (16-10, 16-17, 16-15). The board approves the panel for a fresh device; the existing-device case was not put to Mark.
3. *Production is first measured after the one-way step.* A3, A5, the AUD value and unattended migration are all first seen in the real deploy, and a device at database 11 cannot return to the old build (16-15).
4. *The no-network gate allows what it should forbid.* The plans' own injectable-fetch pattern passes under the regex (16-09).
5. *Development and earlier tools.* The dev server, `vite preview` and the policy conformance have no path past the panel, and the phase's one check runs less than Phase 15's did (16-10, 16-13, 16-15).

**Scope.** I found no scope creep. The dev entry, `cf.mjs` and the contract file are each used by a later plan. The behind state cannot occur in production in this phase (the data version stays 1), so its surfaces are proven only against the dev entry; that is the right amount for STORE-04 now.

**Security.** The Worker's own verification, the refusal order, owner-from-token, no CORS, `no-store`, no logging, and the outside check on every deploy are sound. Residual points are small: the PRAGMA allowance in `cf.mjs`, and the unchecked transitive packages in 16-02.

**Overall risk: MEDIUM.** No single defect breaks the goal. The risk sits at the launch: an automatic, unrecoverable replace on devices, first verified in production after it can no longer be undone.

**Concern counts:** HIGH 0, MEDIUM 10, LOW 38.

**Not checked**
- Anything that needs the real services: Access sending the assertion to this Worker (A3), production D1 accounting of no-op writes (A1), Worker CPU time (A5), the deploy token's D1 permission (A2), `wrangler d1 migrations apply --remote` running unattended (A10).
- `@cloudflare/vitest-plugin` and `jose` are not installed, so I could not run the two-project config, `cloudflareTest`, or any workerd test; the research's scratch run is the only evidence.
- I did not run the test suite, a build, wrangler, or any Playwright tool. Board geometry (boxes, gaps, the 983 rule) was not measured.
- `deploy.test.mjs`'s fakes, `15-offer-conform.mjs` beyond its imports, and the body of `13-board-actions.mjs` and `13-board-pieces.mjs` were not read.
- What Mark's devices currently hold, which sets the real stake of the export-first concern.


---

## Claude Review (claude-fable)

# Phase 16 plan review

Every finding below was checked against the worktree at `2558297c`, where `app/` is unchanged since the plans' `38c7c158` baseline. Plan references like `16-10-PLAN.md:134` are files in the phase folder. Nothing in the repo was changed; the only commands run were read-only (git, grep, and `wrangler … --help` on the pinned 4.169.0).

## 16-01

**Summary.** Rewrites D16 as settled, creates the row file, row checker and record, asks Mark one look and two decides, then updates PROJECT.md and CLAUDE.md after approval.

**Strengths**
- The line targets are right: `product-requirements/03-decision-register.md:22` (table row) and `:429` (section), `.planning/PROJECT.md:86,131,146`, `.claude/CLAUDE.md:17`, `PRODUCT.md:119`.
- "Accepted as revised" appears 4 times today, so the `-ge 5` check at `16-01-PLAN.md:167` does bite.
- PRODUCT.md is left to Sid and made a precondition of 16-15 rather than edited here.

**Concerns**
- **MEDIUM**: The `file-number` option (`16-01-PLAN.md:137`) reopens locked D-03 and is not carried through. `16-06-PLAN.md:85` sets DATA_VERSION 9 in that case, but `16-06-PLAN.md:32,148` pin `{1, 9, 6, 4}`, `16-07-PLAN.md:160` tests "dataVersion 1", and `16-11-PLAN.md:155`, `16-15-PLAN.md:27,90` hardcode 1 and 2. Only `table-per-kind` has a stop (`16-01-PLAN.md:162`).
- **LOW**: Task 1 writes `D16 — Settled` into the table row and heading before Mark approves (`16-01-PLAN.md:109`); only the Status line says Proposed.

**Suggestions**
- Drop `file-number` (D-03 is decided) or give it the same stop-and-replan note.
- Keep the table row at its current status until Task 3.

**Risk: LOW.** Documentation only; the one real hazard is an option nobody downstream can honour.

## 16-02

**Summary.** Pins jose 6.2.18 and @cloudflare/vitest-plugin 1.10.0 after Mark's package check, proves them in a scratch `npm ci --ignore-scripts`, then installs both into the main checkout's `node_modules`.

**Strengths**
- `--package-lock-only` suits the worktree: `app/node_modules` here is a symlink to the main checkout, so a normal install would write there.
- The "nothing already locked moved" check against `38c7c158` is a real guard.

**Concerns**
- **MEDIUM**: Task 3 (`16-02-PLAN.md:119`) runs `npm install --no-save …` in the main checkout, whose lockfile does not yet hold the pins. Transitive versions resolve fresh, and without `--ignore-scripts`.
- **MEDIUM**: The install-script prohibition covers only the two named packages. The tree already holds transitive packages with `postinstall: node install.js` (`workerd` 1.20261127.1, `esbuild` 0.28.2), and the plugin may pull other versions of them.
- **MEDIUM**: The verify (`16-02-PLAN.md:124`) tests only that two `package.json` files exist, not their versions. This folder is what the production bundle later reads jose from (`16-05-PLAN.md:27`).

**Suggestions**
- After the pins reach main, run `npm ci` there so `node_modules` comes from the lockfile.
- Have the verify compare installed versions with the lockfile.

**Risk: MEDIUM.** Supply-chain care is good at the pin and weak at the one install that feeds production.

## 16-03

**Summary.** Moves IndexedDB to version 11 with `syncMeta` and `syncState`, adds `applyFirstCopy` (one transaction, replace not merge), the drafts rule and the waiting count.

**Strengths**
- The test edits match source: one `toBe(10)` at `app/tests/db-upgrade-10.test.js:118`, `ALL_STORES` at `app/src/store/db.test.js:36`, loops at `:92,122,154,269`.
- The existing ratchet (`db.test.js:434-463`) uses a literal 10 and its own store list, so it keeps protecting version-10 profiles after the bump.
- `draftMatchesCreate(record)` (`app/src/domain/draft.js:535`) and `draftFamily` (`:557`) exist as the plan assumes.
- A single transaction follows the `importAll` pattern at `app/src/store/repository.js:387-429`.

**Concerns**
- **MEDIUM**: Drafts on device-only versions are removed, and Export never carries drafts (`repository.js:430-433`). The export-first row in 16-14 does not tell Mark to finish open drafts.
- **MEDIUM**: The upgrade is one-way. Once a device opens at 11, an earlier build cannot open it, so a bad first deploy can only be fixed forward.
- **LOW**: The prohibition "No module but repository.js imports idb" (`16-03-PLAN.md:44`) is false at HEAD. `app/src/store/db.js:1` imports idb; `repository.js:1-5` does not.
- **LOW**: `seedIfEmpty` checks emptiness then writes three separate transactions (`app/src/store/seed.js:42-46`). A second tab booting mid-seed can put seed rows after another tab's `applyFirstCopy`. This is harmless while central equals the seed and latent for Phase 17.

**Suggestions**
- Reword the idb prohibition to "no module but db.js".
- Add a test that a late seed put cannot land after a first copy, or make `seedIfEmpty` one transaction.

**Risk: MEDIUM.** Well tested, but irreversible on every device.

## 16-04

**Summary.** Adds the library Bar list (decision 45) with its specimens on `/components` and a board spec.

**Strengths**
- `BarButton` spreads `...rest` before its fixed `className` and `tabIndex` (`app/src/ui/library/BarButton.jsx:35-40`), so `aria-expanded` and `aria-controls` pass through unchanged.
- A router link inside a library piece has precedent (`BarStatusItem.jsx:17`).
- Decision 45 is recorded as approved (`.planning/sketches/018-control-library/README.md:107`).

**Concerns**
- **LOW**: The live Bar list's Search row has no stated target. STATE.md:227 (13-05 A11) requires every live link on `/components` to lead to `/components`.
- **LOW**: The section title says "· proposed" (`16-04-PLAN.md:96`) though the decision is approved.
- **LOW**: `ICONS` has one entry and an unknown icon throws (`BarButton.jsx:22-31`). The row icons live in a second table inside BarList.

**Suggestions**
- State `to="/components"` for the live specimen's Search row.
- Use the board's own section title.

**Risk: LOW.**

## 16-05

**Summary.** Teaches the deploy to stage the whole Worker folder with a `node_modules` link, dry-run bundle it, refuse an unprovisioned config, migrate before upload, and adds the allow-listed `cf.mjs` runner.

**Strengths**
- BUNDLE before SECRETS means a Worker that cannot resolve jose never follows a remote migration.
- It correctly changes what is true today: `realStage` is not exported (`app/scripts/deploy.mjs:64-73`) and STAGE names two files (`:213-216`).
- Stage removal is `fs.rmSync` recursive (`deploy.mjs:72`), which unlinks a symlink rather than following it; the plan tests this.

**Concerns**
- **MEDIUM**: `d1 info DB` is on the allow-list (`16-05-PLAN.md:33,165`), but in 4.169.0 `wrangler d1 info <name>` takes "The name of the DB" only. `execute` and `migrations apply` take "name or binding". The command will likely fail with the binding.
- **MEDIUM**: A10 (unattended migration) is first tested on production. Wrangler's help says the command "will prompt you to confirm" and lists a no-prompt flag; `realSpawn` inherits stdin (`deploy.mjs:50`). A prompt would hang the deploy after all gates pass.
- **MEDIUM**: Nothing gates what the link points at. Gate 8 checks only that the wrangler binary exists (`deploy.mjs:192-194`), and the digest covers staged files only (`:264,345`).
- **LOW**: `listFiles` treats a directory symlink as a file (`deploy.mjs:58-59`) and would throw. The plan's `link`/`list` change must skip it, and that deserves its own test.
- **LOW**: "one SELECT or PRAGMA" lets through PRAGMAs that change state, and a SELECT on `makers` can print emails into a transcript.
- **LOW**: `deploy-bundle.test.mjs` spawns real wrangler up to three times with 60 s timeouts in the default suite, so every later `npx vitest run` pays for it.

**Suggestions**
- Allow `d1 info sprinkles`.
- Prove unattended migration locally (`--local`, stdin closed) in this plan, and pass the no-prompt flag.
- Add a gate that the installed jose version equals the gated commit's lockfile.
- Allow-list named PRAGMAs only.

**Risk: MEDIUM.**

## 16-06

**Summary.** Adds the workerd test project, migration 0001, the D1 binding and vars with placeholders, and `DATA_VERSION = 1` on both sides with a parity test and a shape pin.

**Strengths**
- The pinned values are right: `STORE_SCHEMA_VERSION = 9` (`app/src/store/transfer.js:63`), `VERSION_SCHEMA_VERSION = 6` (`app/src/data/olive-oil.js:14`), `BATCH_SCHEMA_VERSION = 4` (`app/src/domain/batch.js:21`).
- The parity pattern has a working model in `app/sw/routes.js:6-7`.

**Concerns**
- **MEDIUM**: `records_by_seq` is not unique. Cursor paging skips or repeats rows if two share a seq, and this is the first, one-way migration.
- **LOW**: A second, unexported `VERSION_SCHEMA_VERSION = 6` sits at `app/src/domain/newRecipe.js:27`. The pin watches only the exported one.
- **LOW**: `app/vitest.config.js:6-10` has no include today. The split into projects must keep `scripts/*.test.mjs` and `worker/index.test.js` in the node project; the "same test count" truth covers this only if the count is actually recorded.

**Suggestions**
- Make the index `UNIQUE (maker_id, seq)`.
- Pin both copies of the version constant.
- Record the before and after test counts in the summary.

**Risk: LOW.**

## 16-07

**Summary.** Adds Access token verification with jose, the request pipeline (403, 400, 426, 405, 503, 404) and `GET /api/state`; fixes the Phase 15 walk to stage the many-file Worker.

**Strengths**
- The Worker calls `env.ASSETS.fetch` first today (`app/worker/index.js:55-67`); the plan moves `/api/` ahead of it.
- The service worker never answers `/api` (`app/sw/routes.js:10`) and handles only navigations (`app/sw/sw.js:27-31`), so API fetches go uncached to the network.
- It correctly spots that `startServer` copies only two files (`15-offline-walk.mjs:136-142`).
- 403 before everything else leaks nothing about the API's shape.

**Concerns**
- **MEDIUM**: Internal contradiction. The header rule `/^[1-9][0-9]*$/` (`16-07-PLAN.md:104`) makes "0" a 400, but Task 3 expects "426 for 0" (`:160`).
- **MEDIUM**: Find-or-create sends `INSERT … ON CONFLICT DO NOTHING` on every request (`:104`). `16-08-PLAN.md:37,140` asserts a repeat request "sends no write statement" with a wrapped db, which will fail against it.
- **MEDIUM**: "Any thrown error is null" turns a key-fetch failure or a wrong team domain into the same 403 as no sign-in, and the Worker logs nothing. The first production failure would be undiagnosable.
- **LOW**: Several sequential D1 round trips per request where one batch would do.

**Suggestions**
- Pick one answer for "0" (400 fits the rule).
- Use SELECT first, INSERT only when missing.
- Answer 503 with a distinct error word when the key set cannot be fetched.

**Risk: MEDIUM.**

## 16-08

**Summary.** Generates the Worker's seed file, seeds each maker once with a guarded batch, and adds `GET /api/copy` with cursor paging.

**Strengths**
- The guarded insert (`… WHERE ? > m.seed_rev` inside one batch, `16-08-PLAN.md:115`) makes two concurrent first requests safe: the second batch inserts nothing.
- The device-side model stays single-owner, per the stated assumption delta (`16-08-PLAN.md:88-92`).

**Concerns**
- **MEDIUM**: Its no-write test depends on rewriting 16-07's find-or-create (see 16-07). No task owns that change.
- **LOW**: "seq from m.seq plus the record's place" is undefined for a later seed revision that adds only some records. The plan does not say what `makers.seq` becomes.
- **LOW**: `ensureSeeded` runs on every verified request, including ones that end in 404.

**Suggestions**
- Name the api.js change as a task here, or fix it in 16-07.
- Define seq allocation for revision 2 and test it against the unique index.

**Risk: LOW.**

## 16-09

**Summary.** Adds the one network module, `runFirstCopy` (validate everything, then one apply), a fake central store with a written contract, and rewrites the no-network gate.

**Strengths**
- `redirect: 'manual'` with opaque redirect named `signedOut` means a login page is never parsed as data.
- The all-or-nothing tests snapshot every store.
- The two-repositories test covers the two-tab race.

**Concerns**
- **MEDIUM**: The gate cannot see the real call path. Today's rule matches `\bfetch\s*\(` (`app/tests/hosting-repo.test.js:49-51`) and the rewrite keeps that shape (`16-09-PLAN.md:158`). `client.js` calls `fetchFn(…)`, which the pattern does not match, so the "literal `/api/` first argument" rule checks nothing there.
- **MEDIUM**: 16-10 passes "the global fetch" from `FirstCopyPanel.jsx` (`16-10-PLAN.md:108`), a bare reference in a second source file that the gate also cannot see.
- **LOW**: `validateStoreFile(parsed)` takes one argument (`app/src/store/transfer.js:686`). The plan's "with the device's reference tables" implies assembling a whole store file. I did not read the function body, so what it requires is an open question.
- **LOW**: The contract is written from plan text in the same wave as the Worker; the contradictions in 16-07 would be copied into it.

**Suggestions**
- Ban the identifier `fetch` (not just calls) outside `client.js`, and let only `client.js` bind the global.
- Have the panel pass no fetch at all; tests inject one.

**Risk: MEDIUM.**

## 16-10

**Summary.** Builds the first-copy panel and the Shell gate, the local dev entry, the Playwright fake and joiner, and updates the board check and Phase 15 walk to run on a joined device.

**Strengths**
- The dev entry fails closed: any non-private hostname gets 403, so an accidental deploy of it serves nothing.
- Joining and the gate land in one plan, so the board check and walks are not broken between plans.
- New routes are picked up by the walk automatically (`15-offline-walk.mjs:210` reads `router.jsx`).

**Concerns**
- **HIGH**: `app/tests/components-ring.test.js` will fail, and no plan touches it. It is in the default suite, serves the build with Vite `preview()` (`:39-51`, no `/api`), and opens `/components` in fresh contexts with service workers blocked (`:65-78`), waiting for `.cp-page`. `/components` is a Shell child (`app/src/router.jsx:146,173`), so every fresh context gets the panel. That breaks `npm test`, which is deploy gate 10 (`app/scripts/deploy.mjs:204-205`). The task verifies run subsets (`16-10-PLAN.md:111,137`), so no task owns the fix.
- **HIGH**: `15-policy-conform.mjs` is orphaned. It opens fresh contexts from a static server (`:561-565`, `:1058`), no plan updates it, and it is dropped from `16-check.sh`. After the gate it cannot reach `/privacy` or Home.
- **MEDIUM**: The panel's own link is a dead end. The board's Working and Stopped states carry `<a href="/privacy">Privacy and network policy</a>` (`getting-your-copy.html:1303`), while the gate shows the panel "at /, /notebook and /privacy alike" (`16-10-PLAN.md:29`, `16-17-PLAN.md:114`). Pressing it changes the address and shows the same panel.
- **MEDIUM**: `npm run dev` and `vite preview` (`app/package.json:7,9`) have no `/api`. Every fresh profile there ends at "Couldn't finish", and no dev path is planned.
- **LOW**: `worker-dev/wrangler.jsonc` takes "the assets block as the production config's" (`16-10-PLAN.md:134`), which resolves relative to a different folder. The scratch-site layout should be stated.

**Suggestions**
- Add `components-ring.test.js` and `15-policy-conform.mjs` to this plan's files and join them (the fake belongs under `app/tests` so an app test can import it).
- Ask Sid and Mark what the policy link does on an unjoined device before building; exempting `/privacy` means the run must live in the provider, not the panel.
- Say how local development reaches a joined state.

**Risk: HIGH.** The largest plan, marked low confidence, with a certain suite break.

## 16-11

**Summary.** Checks `/api/state` when a joined device opens, shows "Update needed" in the bar when it answers 426, and adds the This device page.

**Strengths**
- The `attention` state exists (`BarStatusItem.jsx:23`).
- The Export-while-behind test with a request spy is the right proof for STORE-04.
- Treating every failure but 426 as "unknown" keeps the bar quiet when offline.

**Concerns**
- **MEDIUM**: The count is "refreshed when the store revision changes" (`16-11-PLAN.md:98`). `storeRevision` is Shell state bumped only after an import (`app/src/ui/Shell.jsx:255,576`); a Save does not touch it. The plan's own behaviour "after a version is saved … 1 waiting" (`:122`) needs a signal that does not exist.
- **LOW**: Being behind is not remembered. A behind device opened offline shows nothing.
- **LOW**: The page's state when the device is not behind is not drawn or stated.

**Suggestions**
- Name the change signal (a repository-level subscription, or re-read on save and on route change) and cover a save from another tab.
- Say what `/this-device` shows when not behind.

**Risk: MEDIUM.**

## 16-12

**Summary.** Folds Search, Import and Export into the Tools list from 724 to 1099 and places the status item and Update beside it.

**Strengths**
- The breakpoints exist: `app/src/styles/shell.css:784` (1099.98), `app/src/styles/app.css:2432` (983.98), and the hook pattern at `app/src/ui/useBelowDesktop.js:15,39`.
- The list reuses the Import error panel's layer (`shell.css:220-222`, `tokens.css:415`), and opening one closes the other.
- Keeping the file input outside the list avoids losing it when the list closes.

**Concerns**
- **MEDIUM**: `15-offer-conform.mjs` holds the bar with Update to sketch 020 and is dropped from `16-check.sh`, though this plan and 16-11 change that bar.
- **LOW**: The 1100 cut is decided twice, in a JS hook and in CSS; the two can disagree for a frame on rotate.

**Suggestions**
- Keep the offer conformance step in the phase check.
- Test a rotate across 1100 with the list open.

**Risk: LOW.**

## 16-13

**Summary.** Adds the first-copy walk with old-profile, two-tabs and second-identity modes, and the note on raising DATA_VERSION.

**Strengths**
- Building the real `38c7c158` app and upgrading its profile is the right proof for STORE-06.
- The second-identity check reads the local D1 to prove records are per maker.

**Concerns**
- **MEDIUM**: `--old-profile` says "reload; assert database version 11" (`16-13-PLAN.md:106`). Updates are by prompt (`app/vite.config.js:21`, `app/sw/sw.js:7-9,34`), so the old service worker keeps serving the old build until Update is pressed. The step either fails or passes only with service workers blocked, which skips the path Mark's devices take.
- **LOW**: No mode covers Update pressed while offline or with a lapsed sign-in.

**Suggestions**
- Press Update as `15-offline-walk.mjs:319-326` does.
- Add an offline-Update mode and a signed-out mode.

**Risk: MEDIUM.**

## 16-14

**Summary.** Probes the token, has Mark read the AUD tag and export each device, creates the remote D1 database and writes its id and the AUD into the config.

**Strengths**
- Migrations are left to the announced deploy, so provisioning writes no schema.
- The policy page makes no location claim (`app/src/ui/PrivacyPage.jsx:157`), so creating the database changes no on-screen words.

**Concerns**
- **MEDIUM**: The export row expects "a file named for today" (`16-14-PLAN.md:90`). The name is always `sprinkles-store.json` (`app/src/ui/Shell.jsx:430`), so two devices produce same-named files.
- **MEDIUM**: The row does not say that drafts are not exported and that drafts on Mark's own recipes will be removed.
- **MEDIUM**: `d1 create sprinkles` passes neither `--location` nor `--jurisdiction`, both of which 4.169.0 offers. The choice is permanent, and Mark is not asked.
- **LOW**: The `d1 info DB` fallback (`:130`) will likely fail (see 16-05).

**Suggestions**
- Fix the expected file name and have Mark label each device's file.
- Tell him to save or finish open drafts first.
- Ask where the database should live before creating it.

**Risk: MEDIUM.**

## 16-15

**Summary.** Writes the phase's one check script, runs the first data API deploy from main, writes the device rows, and records the result.

**Strengths**
- `check-api-inside` is consistent with the pipeline: a signed-in navigation carries no data version header, so it gets the 400 JSON, and the service worker does not answer `/api`.
- The LAN pair (join first, then restart ahead at the same origin) is correctly reasoned.
- The record reads a maker count, never an email.

**Concerns**
- **HIGH**: Access sending the token (A3), the key fetch, the D1 binding and the migration are first exercised by the same deploy that puts every device's data behind the panel. The row order puts three first-copy rows before `check-api-inside` (`16-15-PLAN.md:92`). If any piece fails, each updated device sits at "Couldn't finish" with no rollback.
- **MEDIUM**: `16-check.sh` (`:88`) drops steps `15-check.sh` runs: `--pens` (`15-check.sh:89`), offer (`:97`), policy (`:100`), and two of four board specs (`:104`). This phase changes the bar, `ReadingLayout.css` and the upgrade path those steps cover.
- **MEDIUM**: The iPhone receives the build too and is not checked.
- **LOW**: Task 1 is very large for one executor.

**Suggestions**
- Make `check-api-inside` the first row, done on the Mac before Update is pressed anywhere; the old build stays until Update is pressed, so this costs nothing.
- Carry every `15-check.sh` step into `16-check.sh` or say why each is dropped.
- Add a row for what the iPhone shows.

**Risk: HIGH.**

## 16-16

**Summary.** Adds the undated Reading layout (decision 44) and the status item's second phrase, hidden visually from 983 down.

**Strengths**
- Both are small, pure library changes with the privacy page held unchanged.
- The assumption about the accessible name is flagged openly (`16-16-PLAN.md:78`).

**Concerns**
- **MEDIUM**: The plan drops the approved "This device, …" name. Sketch 021's README records it twice (`README.md:55` for `decide-p16-device-page-name`, and `:108`). The board markup carries no `aria-label` on any of its nine status items, so the two sources disagree. The plan picks one and raises it "at the board check", after 16-11 and 16-12 have pinned it in tests.
- **LOW**: The policy conformance step is not re-run after the `ReadingLayout.css` change.

**Suggestions**
- Put the name to Sid and Mark before this plan runs.

**Risk: LOW.**

## 16-17

**Summary.** Completes the panel's Stopped and Too old states, D-10's Ready, focus and spoken lines, and holds every state to the board in both engines.

**Strengths**
- The stopped words match the board ("Nothing was changed on this device. Check the connection, then try again.").
- D-10's Ready is measured as words rather than claimed against a drawing that does not exist.

**Concerns**
- **HIGH**: A lapsed sign-in has no way out. `signedOut` ends as Stopped (`16-09-PLAN.md:107`, `16-17-PLAN.md:87`) with "Check the connection" and Try again. App navigations are answered from the precache (`app/sw/sw.js:27-31`), so neither a reload nor Try again reaches the login, and the device's recipes stay hidden behind the panel. The session lasts a month (`16-CONTEXT.md:121`), so this is infrequent, but no plan handles or tests it (`16-11-PLAN.md:36` defers "sign in again" to Phase 17).
- **MEDIUM**: Update pressed while offline hides the device's recipes until a connection returns. The board draws this, but no row asks Mark to accept it.
- **MEDIUM**: It inherits the policy-link dead end and makes it explicit (`16-17-PLAN.md:114`).
- **LOW**: The 10 s wait for an active service worker (`16-09-PLAN.md:90`) is paid in full by every joined context with service workers blocked, and may be too short on a slow first visit.

**Suggestions**
- On `signedOut`, make Try again a top-level navigation to a path the service worker does not answer, so the login appears.
- Skip the wait when no registration exists.
- Add a row for Update while offline.

**Risk: HIGH** until the signed-out path exists.

## Cross-plan findings and overall risk

**Ordering.** The wave order holds on paper. The one hidden dependency is 16-08 needing a change to 16-07's maker creation.

**Deploy lock.** Main cannot be deployed from 16-06 until 16-14 (`16-06-PLAN.md:192`), and the deploy runs only from main (`deploy.mjs:144-145`). No hotfix can reach sprinkl.es during the phase; this should be stated and accepted.

**Do the plans achieve the phase goal?** Mostly. The central store, per-maker seed, the atomic replace and the data-version refusal are well designed and well tested. The gaps are at the edges of the first copy: a lapsed sign-in, the policy link, and the tools that open fresh profiles.

**Fix before execution, in order:**
1. 16-10: the ring test and the policy conformance tool break with no owner.
2. 16-17: the signed-out dead end.
3. 16-15: prove the API from inside on one device before any device takes Update.
4. 16-07 and 16-08: the two contradictions.
5. 16-09: the network gate that cannot see `fetchFn`.
6. 16-02 and 16-05: tie the bundled jose to the lockfile; fix `d1 info`; prove unattended migration locally.

**Not verified (open questions).**
- Whether Access sends the assertion header to this Worker (A3).
- The plugin's transitive dependencies; it is not installed.
- What `validateStoreFile` requires of its input.
- Whether 16-05's config gate already refuses at wave 1 or only from 16-06.

**Overall risk: HIGH as written, MEDIUM once items 1 to 3 are fixed.** The irreversible parts (database version 11, the first migration, the database's location) are the reason to settle these before the first deploy rather than after.


---

## Consensus Summary

Six reviewers read all 17 plans against the repository, and every one cited source lines. Bishop then checked every HIGH and MEDIUM concern in each review against the plan text and the code, and marked it confirmed, partial or refuted. The tables under "Verification coverage" at the end of this file hold those verdicts. Where a reviewer's section and a verdict table disagree, the verdict table stands: reviewers rated most findings one step too high, and nine of their concerns were refuted.

The severities below are Bishop's, not the reviewers'.

### Agreed Strengths

- The D16 approval gate comes first and nothing remote can run before Mark's recorded approval (16-01, 16-14).
- The Worker refuses anything but GET and checks the data version before it answers (16-07). Two reviewers claimed the order was wrong or unclear and both were refuted: `16-07-PLAN.md:29` and `:104` state it.
- The real dry-run bundle before any Keychain read or remote step (16-05).
- The plans cite the current code accurately; reviewers' line citations into `app/` were mostly exact, so the plans rest on the real files.

### Agreed Concerns

Raised by two or more reviewers and confirmed by Bishop.

1. **HIGH. The waiting count has no working trigger (16-03, 16-11).** Qwen, Ergo, Carbon, Neon. 16-11 refreshes the count "when the store revision changes", but the only writer of that revision is `app/src/ui/Shell.jsx:576`, after an Import, and the repository has no change signal. A Save never raises "Update needed · N waiting", which is the one visible behaviour D-08 asks for. The plan's own test at `16-11-PLAN.md:122` cannot pass on the trigger it names.
2. **HIGH. The panel's policy link leads back to the panel (16-10, 16-17).** GLM, Carbon, Neon, Astra. "Privacy and network policy" goes to `/privacy`, where the panel stands again, and `16-17-PLAN.md:114` pins that in a test. The link is in the approved board (`.planning/sketches/021-sync-in-the-bar/getting-your-copy.html:1303`), so what it should show is a design answer for Mark, not a planner choice.
3. **HIGH. Places stays while its nav is left out (16-10).** Neon, Astra. A press dims the page, and a Tab press throws on a null ref at `app/src/ui/Shell.jsx:363` (line 353 is guarded; 363 is not).
4. **MEDIUM to HIGH. The raw button in `BarList.jsx` fails the control scan (16-04).** Ergo, Neon. `app/src/ui/tabindex-scan.test.js:38-45` and `:191-194`. It is a certain red gate, fixed by one allowlist line in a test file the plan does not list in `files_modified`.
5. **MEDIUM. The second phrase is 2.22 px wider than the board (16-16).** Carbon, Neon. Measured in Playwright WebKit at 1366 (235.47 against 233.25) and 2.13 px in Chrome, against a 0.5 px conformance tolerance. `app/src/ui/library/BarStatusItem.css:14-16`. Not checked on the iPad.
6. **MEDIUM. The `--old-profile` walk says "reload" where the old service worker needs Update pressed (16-13).** GLM, Qwen, Ergo. `app/sw/sw.js:7-9` and `:25`, `16-13-PLAN.md:106`. It fails loudly, not silently.
7. **MEDIUM. Main cannot deploy from wave 1 until the last waves, and no hotfix path is named (16-05, 16-06).** GLM, Qwen. `16-05-PLAN.md:143` and `:215`. The freeze is deliberate; the gap is that the plans do not say what to do if the live app needs a fix meanwhile.
8. **MEDIUM. Update pressed on This device or on the Too old panel skips the refusal notice (16-11, 16-17).** Ergo, Astra. `busy` and `refused` are also separate for each `useNewBuild()` call.
9. **LOW. `navigator.serviceWorker.ready` never settles where service workers are blocked (16-09).** Qwen, Carbon. Measured: each fresh-context join waits the full 10 seconds, about 20 seconds per board-check run.

### Single-reviewer findings Bishop confirmed

Each was raised by one reviewer and confirmed against the code. Under the consensus gate a confirmed judgment-class finding counts alone.

- **HIGH (Astra). `validateStoreFile` passes a broken copy (16-09).** It returns `ok: true` for an empty copy, a truncated copy, no recipes, a missing version, a duplicate version and an orphan batch (probe run). The plan rests the one destructive, one-shot replace on it. `app/src/store/transfer.js:669-675` and `:835-872`, `16-09-PLAN.md:28,107`.
- **HIGH (Carbon). `components-ring.test.js` breaks the full suite (16-10).** It opens `/components` on a fresh profile with no API, so it meets the first-copy panel and times out; no plan touches it. `app/tests/components-ring.test.js:37-73`.
- **HIGH (GLM). No plan covers local or static serving once the panel gates every route (16-09, 16-10, 16-17).** `16-RESEARCH.md:521-523` asks for a bypass under `import.meta.env.DEV`; no plan mentions it, `run dev` or `preview`. `.planning/ROADMAP.md:108` promises the copies at the preview address keep Export, and the device-UAT convention (build, then `preview --host`) would show the panel. This is the same root as the Carbon finding above.
- **HIGH (Carbon). One polite region, two plans in one wave (16-10, 16-11, 16-17).** 16-17 must speak through the shell's region without `Shell.jsx` in its files, while 16-11 edits `Shell.jsx` in the same wave, and the region already carries "Update ready." `app/src/ui/Shell.jsx:590-592`.
- **MEDIUM (Astra). Import from the Tools list can skip the open-pen refusal (16-12).** `Shell.jsx:483-507` against `:516-552`. No planned test fails if this is left.
- **MEDIUM (Astra). The network gate cannot see a call made through `fetchFn` (16-09).**
- **MEDIUM (Astra). The phase check drops Phase 15's `--pens`, offer and policy conformance (16-15),** though this phase changes the bar and ReadingLayout.
- **MEDIUM (Qwen). `check-api-inside` gets the 400 `dataversion` answer, not a 200 (16-15),** and the row does not say that is the pass. No plan scripts an inside request, which success criterion 4 asks for. `16-15-PLAN.md:92`, `16-07-PLAN.md:29`.
- **MEDIUM (Qwen). The `table-per-kind` option stops the phase for a replan and the row does not say so (16-01).** `16-01-PLAN.md:111` and `:162`, `16-06-PLAN.md:85`.
- **MEDIUM (Ergo, Astra, Neon, Astra 6.3; not single-reviewer). `/api/state` is expected to answer `seq 0, total 0` after the seed has run (16-07, 16-08).** `16-07-PLAN.md:106` against `16-08-PLAN.md:115`.
- **MEDIUM (Ergo). 16-01 re-asks choices CONTEXT gives to Claude,** which makes wave 2 onward wait on Mark.
- **MEDIUM (Ergo, Carbon; not single-reviewer). The status item can show below 724 (16-11, 16-12).** `app/src/styles/shell.css:1301-1303` hides only `.shell__place`.
- **MEDIUM (GLM). A wrong AUD tag gives a silent 403 that the panel reports as a connection problem (16-07, 16-09).**

### Divergent Views

- **Refuted headline findings.** GLM's top HIGH ("the behind path answers 503, not 426") is wrong: `16-07-PLAN.md:29` and `:104` put the 426 check first. Astra's "version check order is ambiguous" is refuted by the same lines. Ergo's `/apis` routing HIGH is refuted: `16-07-PLAN.md:104` routes `/api/` and `/api` only. Astra's "ledger contradiction" on ids is D-02's rule.
- **Severity.** Bishop rated the BarList scan failure MEDIUM in the Ergo check and HIGH in the Neon check. Both agree it is a certain test failure with a one-line fix; treat it as a must-fix that is cheap.
- **Not verified by anyone.** Two claims about 16-06 (task order with the Workers Vitest plugin) were read, not run, because `@cloudflare/vitest-plugin` and `jose` are not installed. Nothing was checked on the iPad or on sprinkl.es.

### Reviewer scoreboard (Bishop's verdicts on HIGH and MEDIUM concerns)

| Reviewer | Time | Scored | Confirmed | Partial | Refuted | Wrong citations | Confirmed HIGH (Bishop) |
|---|---|---|---|---|---|---|---|
| opencode-astra | 5.8 min | 43 | 30 | 11 | 2 | 1 | 1 |
| opencode-neon | 10.0 min | 40 | 20 | 18 | 2 | 5 | 5 |
| opencode-carbon | 29.3 min | 36 | 16 | 17 | 3 | 4 | 4 |
| opencode-ergo | 11.8 min | 25 | 12 | 11 | 2 | 3 | 1 |
| opencode-qwen | 8.4 min | 16 | 7 | 9 | 0 | 3 | 0 |
| opencode-glm | 2.0 min | 18 | 6 | 10 | 2 | 8 | 1 |

### Later reviewers (Astra 6.3 and Fable)

Two more reviews ran on the same prompt after the summary above was written. Bishop scored both the same way.

**One more confirmed HIGH (Astra 6.3 only):**

- **HIGH. A device holding the Phase 15 build keeps serving it until Update is pressed (16-15).** The hosted device rows expect "Getting your copy" straight away. `app/sw/sw.js:7-9`, `16-15-PLAN.md:92`. This is the same mechanism as agreed concern 6, applied to the end-of-phase device rows.

**One more confirmed HIGH (Fable only):**

- **HIGH. A lapsed sign-in on a device that has not joined is a dead end (16-09, 16-17).** `signedOut` shows "Couldn't finish. Check the connection", and a reload is served from the precache, so the login never appears. `16-09-PLAN.md:107`, `16-17-PLAN.md:87`, `app/sw/sw.js:27-31`. The steered Fable run raised the same point at LOW.

That makes nine confirmed HIGH findings.

**Corroboration.** Astra 6.3 raised four of the HIGHs above unprompted (the validator, the policy link, Places with no nav, the waiting count). Fable raised four (`components-ring.test.js` at HIGH; the waiting count, local and preview serving, and the policy link at MEDIUM) and missed Places with no nav and the polite region; it named `validateStoreFile` only as an unread open question and applied the old-build mechanism to 16-13 without saying the 16-15 rows fail. The steered Fable run raised the validator, the waiting count, local and preview serving and the polite region. So the validator (Astra, Astra 6.3, steered Fable), local and preview serving (GLM, Fable), the ring test (Carbon, Fable) and the polite region (Carbon, steered Fable) are no longer single-reviewer findings.

**New confirmed MEDIUM findings:**

- 16-01: `product-requirements/README.md:22` still says storage is open; no plan edits it. (Astra 6.3)
- 16-04, 16-16: `13-board-check.mjs:98,329` launches WebKit only, yet both plans claim Chromium. (Astra 6.3)
- 16-04: Escape on the Tools list also cancels an untouched pen (`app/src/ui/RecipePage.jsx:301-315`). (Astra 6.3)
- 16-05: MIGRATE PASS prints if the wrangler prompt is declined in a terminal (`app/scripts/deploy.mjs:49-51`). (Astra 6.3)
- 16-05: nothing ties the bundled jose to its pin; the digest skips node_modules. (Astra 6.3)
- 16-06: Task 1 needs Task 2's D1 binding. Confirmed by reading; not run, the Workers Vitest plugin is not installed. (Astra 6.3)
- 16-07: header `0` is 400 at `16-07-PLAN.md:104` and 426 at `:160`. (Astra 6.3)
- 16-07, 16-08: every verified request still sends the maker INSERT, against "issues no write". (Astra 6.3 MEDIUM; Fable, rated LOW by Bishop)
- 16-08: a later seed gets seq 79, not "the next seq" (`16-08-PLAN.md:115` against `:141`). (Astra 6.3; Fable partial, the plan's own test pins it)
- 16-09: the paging loop never compares received with total; same root as the validator HIGH. (Astra 6.3)
- 16-12: `app/src/ui/Shell.flyout.test.jsx:332-333,425-432` pins Import and Export at 1024; the file is not in `files_modified`. (Astra 6.3)
- 16-13: no words or test for STORE-06's "the app says so" (`app/src/main.jsx:49`). (Astra 6.3)
- 16-14: the export row expects "a file named for today"; the app writes `sprinkles-store.json` (`app/src/ui/Shell.jsx:430`). The gate counts devices, not the separate Safari and Home Screen copies; drafts are not exported; a phone has no Export control (`app/src/styles/shell.css:1301`). (Astra 6.3, Fable)
- 16-14: Mark's exported answer is never written to `16-RECORD.md`, which 16-15 checks before deploying. (Astra 6.3)
- 16-15: `check-api-inside` is not ordered before the first device joins; a failed API is fix-forward only (`16-15-PLAN.md:92`, `16-03-PLAN.md:115`). (steered Fable)
- 16-10: an existing device that is offline at the new build's first open shows only "Couldn't finish" (`16-10-PLAN.md:29`). Partial; a decision for Mark. (steered Fable)
- 16-14: `d1 create sprinkles` sets no location or jurisdiction and Mark is not asked (`16-14-PLAN.md:130`, `16-05-PLAN.md:165`). D1 location permanence was not verified. (Fable)
- 16-16: the link's name drops "This device", against Mark's answer (`.planning/sketches/021-sync-in-the-bar/README.md:55`). (Astra 6.3)

**Certain red tests found at LOW (steered Fable):** `app/worker/index.test.js:98` expects 404 for `/api/x` and will get 403 (16-07); the `maker_id` scan trips on `seed.generated.js` (16-08, `16-08-PLAN.md:170`).

| Reviewer | Time | Scored | Confirmed | Partial | Refuted | Wrong citations | Confirmed HIGH (Bishop) |
|---|---|---|---|---|---|---|---|
| opencode-astra63 | 5.4 min | 73 | 53 | 19 | 1 | 0 | 5 |
| claude-fable | 14.4 min | 28 | 20 | 7 | 1 | 0 | 5 |
| claude-fable-steered (not comparable) | 22.6 min | 10 MEDIUM only | 8 | 2 | 0 | 0 | 4 |

---

## Actionable findings index

This section is the list a replan works from. It was built from Bishop's verdict tables after every reviewer was scored; the tables themselves are under "Verification coverage" below, and a row id here (for example `A63:X12`) names a row in the matching reviewer's table.

Since the reviews, Mark has answered four of these findings. They are recorded in `16-CONTEXT.md` as D-11 (the policy can be read before the copy), D-12 (an existing device with no connection waits, untouched), D-13 (a lapsed sign-in is named, with Sign in) and D-14 (no Places while the panel stands), and drawn in sketch 021 (`getting-your-copy.html`, `getting-your-copy-additions.html`).

### Confirmed findings, matched across reviewers (79)

Row ids: A63 = Astra 6.3 (X rows), A = old Astra (A rows), N = Neon, C = Carbon, E = Ergo, Q = Qwen, G = GLM,
F2 = Fable (R rows from its table; NF6 to NF13 are rows 6 to 13 of its "New findings: true" table, which are not
in its main table. Rows 1 to 5 of that table restate R27, R23, R1, R10, R4 and are not counted twice).
The letter in brackets after a row id is the checker's severity for that row.

Each line: cluster id | short name | plans | severity (the highest any checker gave it) | the reviewers' rows.

- K01 | product-requirements files still say storage is open | 16-01 | MEDIUM | A63:X2(M), C:C1(M)
- K02 | PROJECT.md line 88 still calls storage open | 16-01 | LOW | N:N1(L)
- K03 | Register reads Settled before Mark approves | 16-01 | LOW | A63:X3(L), A:A2(L), F2:NF13(L)
- K04 | file-number option not carried through later plans (version 1 hardcoded) | 16-01,16-06 | LOW | A:A13(L), N:N2(L), F2:R1(L)
- K05 | table-per-kind option forces a replan (and choices given to Claude go to Mark) | 16-01 | MEDIUM | E:E1(M), Q:Q2(M)
- K06 | Main-checkout install is not the lockfile-proven one; verify checks existence only | 16-02 | MEDIUM | A63:X4(L), A:A3(M), N:N3(M), F2:R4(L)
- K07 | No-install-script claim reads two direct packages only | 16-02 | LOW | A63:X5(L), A:A4(L)
- K08 | Export-identical upgrade test fails on exportedAt | 16-03 | LOW | A63:X8(L), E:E4(L)
- K09 | Upgrade 10 to 11 is one-way, fix-forward only | 16-03 | LOW | F2:R6(L)
- K10 | Prohibition 'only repository.js imports idb' is false at HEAD | 16-03 | LOW | F2:NF9(L)
- K11 | seedIfEmpty check-then-write race across tabs | 16-03 | LOW | F2:NF10(L)
- K12 | Raw button in BarList fails the tabindex scan | 16-04 | HIGH | A63:X10(M), N:N7(H), C:C6(M), E:E5(M)
- K13 | Board runner is WebKit only, cannot back two-engine claims | 16-04,16-16 | MEDIUM (A only) | A63:X11(M)
- K14 | Escape on the Tools list also reaches the pen listener | 16-04 | MEDIUM (A only) | A63:X12(M)
- K15 | Search-is-current still is a link, breaks ComponentsPage.test | 16-04 | MEDIUM | C:C7(M)
- K16 | Live Bar list Search row has no stated target | 16-04 | LOW | F2:NF11(L)
- K17 | MIGRATE PASS on a declined prompt | 16-05 | MEDIUM | A63:X13(M), A:A9(M), C:C10(M)
- K18 | Failed migration does not roll back earlier ones (pattern overstated) | 16-05,16-13 | LOW | A63:X15(L), A:A34(L)
- K19 | Bundled node_modules (jose) outside the staged digest, no gate | 16-05 | MEDIUM | A63:X16(M), F2:R9(M)
- K20 | Fake deploy harness labels and git-show fixture do not fit the new gates | 16-05 | LOW | E:E6(L)
- K21 | Config gate freezes every deploy from wave 1 to 16-14, no hotfix path | 16-05,16-06 | MEDIUM | Q:Q4(M), G:G4(M)
- K22 | cf.mjs admits any single SELECT or PRAGMA | 16-05 | LOW | F2:NF7(L)
- K23 | deploy-bundle test spawns real wrangler in the default suite | 16-05 | LOW | F2:NF8(L)
- K24 | Task 1 uses env.DB before Task 2 adds the D1 binding | 16-06 | MEDIUM | A63:X18(M), A:A12(L), N:N12(M), C:C13(L)
- K25 | Shape pin compares constants, blind to an unversioned shape change | 16-06 | LOW (A only) | A63:X20(L)
- K26 | Shape pin message wrong for a STORE_SCHEMA_VERSION change | 16-06 | LOW | E:E8(L)
- K27 | records_by_seq index is not unique | 16-06 | LOW | A63:X21(L), F2:R10(L)
- K28 | Header '0': 400 by the rule, 426 by the test | 16-07 | MEDIUM (B: LOW) | A63:X22(M), A:A14(L), F2:R11(L)
- K29 | Header ' 1' is trimmed before the handler | 16-07 | LOW | A63:X23(L), A:A15(L)
- K30 | Existing route test pins 404 for /api | 16-07 | LOW (A only) | A63:X24(L)
- K31 | 'No makers row' test cannot show that no query ran | 16-07 | LOW (A only) | A63:X26(L)
- K32 | D1 failure has no JSON no-store answer | 16-07 | LOW (B only) | A:A17(L)
- K33 | seq 0 / total 0 state test goes red once 16-08 seeds | 16-07,16-08 | MEDIUM | A63:X27(M), A:A20(L), N:N14(M), E:E10(M)
- K34 | Every verify failure is one silent 403, nothing logged | 16-07,16-09 | MEDIUM | G:G10(M), F2:R13(M)
- K35 | Maker INSERT on every request against 'issues no write' | 16-08 | MEDIUM (A only) | A63:X29(M)
- K36 | Seed drops addedIn, a later seed cannot give the next seq | 16-08 | MEDIUM | A63:X30(M), A:A18(M), C:C16(M)
- K37 | 'Above 45 records needs chunking' contradicts the research | 16-08 | LOW (A only) | A63:X31(L)
- K38 | validateStoreFile checks shape only before the replace | 16-09 | HIGH | A63:X32(H), A:A21(H), C:C18(M), E:E13(L)
- K39 | Paging loop trusts next: no total, cursor or unique-key check | 16-09 | MEDIUM | A63:X33(M), A:A22(M), N:N19(L)
- K40 | Page-2 failure test has no second page | 16-09,16-17 | LOW | A63:X35(L), A:A43(L)
- K41 | Network gate cannot see calls made through fetchFn | 16-09 | MEDIUM | A63:X37(M), A:A24(M), F2:R14(M)
- K42 | Stalled request has no timeout | 16-09 | LOW (B only) | A:A23(L)
- K43 | 10 s service-worker wait where workers are blocked | 16-09,16-17 | LOW | N:N21(L), C:C20(L), Q:Q9(L)
- K44 | Panel's policy link leads back to the panel | 16-10,16-17 | HIGH | A63:X38(H), A:A25(M), N:N23(H), C:C22(H), G:G2(M), F2:R17(H)
- K45 | Places stays with no nav, Tab throws | 16-10 | HIGH | A63:X39(H), N:N22(H)
- K46 | Dev config assets path wrong under worker-dev | 16-10 | LOW | A63:X40(L), A:A27(L), F2:NF6(L)
- K47 | No local dev or preview serving past the panel | 16-10,16-09,16-17 | HIGH | A63:X41(M), A:A28(M), N:N25(M), G:G3(H), F2:R18(H)
- K48 | Shell's kept-edit name stale after the replace | 16-10 | LOW | A63:X42(L), N:N24(L)
- K49 | components-ring.test.js breaks the suite | 16-10 | HIGH | C:C21(H), F2:R15(H)
- K50 | useFirstCopy default with no provider is unstated | 16-10 | LOW | Q:Q10(L)
- K51 | Waiting count never refreshes on a Save (storeRevision) | 16-03,16-11 | HIGH | A63:X44(H), A:A29(M), N:N4(H), C:C4(H), E:E16(H), F2:R19(H)
- K52 | DeviceStateProvider mount point not said | 16-11 | LOW (B only) | A:A30(L)
- K53 | Update through take() skips the shared busy and refusal notice | 16-11,16-17 | MEDIUM | A63:X46(M), A:A31(M), E:E17(M), E:E24(M)
- K54 | Behind state is not remembered offline | 16-11 | LOW | A63:X47(L), F2:NF12(L)
- K55 | Status item shows below 724 | 16-11,16-12 | MEDIUM | C:C26(M), E:E18(M)
- K56 | One polite region, no precedence (16-17 lacks Shell.jsx) | 16-10,16-11,16-17 | HIGH | A63:X72(M), N:N27(M), C:C23(H)
- K57 | Existing fly-out tests pin Import and Export as buttons at 1024 | 16-12 | MEDIUM (A only) | A63:X49(M)
- K58 | Import from Tools skips the chooseImportFile guards | 16-12 | MEDIUM | A63:X50(M), A:A32(M)
- K59 | Hidden second phrase checked by no screen reader | 16-12 | LOW | G:G13(L)
- K60 | --old-profile reload keeps the old build | 16-13 | MEDIUM | A63:X53(M), A:A33(M), N:N31(M), E:E20(M), Q:Q13(M), G:G14(M), F2:R21(M)
- K61 | Nothing shows the app 'says so' on a failed upgrade | 16-13 | MEDIUM (A only) | A63:X56(M)
- K62 | Existing database named sprinkles adopted by name | 16-14 | LOW (A only) | A63:X57(L)
- K63 | Export row expects 'a file named for today' | 16-14 | MEDIUM | A63:X58(M), N:N32(M), F2:R22(M)
- K64 | Export gate: copies not devices, drafts not in the file | 16-14,16-03 | MEDIUM (B: LOW) | A63:X59(M), F2:R5(L)
- K65 | A phone cannot export | 16-14 | MEDIUM (A only) | A63:X60(M)
- K66 | Mark's exported answer never written to 16-RECORD.md | 16-14 | MEDIUM (B: LOW) | A63:X61(M), A:A36(L)
- K67 | AUD tag row has no cross-check, wrong tag found after deploy | 16-14 | LOW | Q:Q14(L)
- K68 | d1 create with no location or jurisdiction | 16-14,16-05 | MEDIUM | F2:R23(M)
- K69 | Hosted device rows skip the Update step from the Phase 15 build | 16-15 | HIGH (A only) | A63:X63(H)
- K70 | A1 has no row or query | 16-15 | LOW | A63:X65(L), A:A39(L), N:N34(L), C:C33(L)
- K71 | Median CPU figure does not answer A5 | 16-15 | LOW | A63:X66(L), A:A40(L)
- K72 | 16-check.sh drops Phase 15 checks (policy conformance orphaned) | 16-15,16-10,16-12 | MEDIUM | A63:X67(M), A:A41(M), N:N35(M), C:C32(M), F2:R20(M), F2:R16(M)
- K73 | Record checks test that text exists only | 16-15 | LOW (A only) | A63:X68(L)
- K74 | check-api-inside shows a 400, no scripted inside request | 16-15 | MEDIUM | Q:Q15(M)
- K75 | Link name drops 'This device' | 16-16 | MEDIUM | A63:X69(M), N:N39(M), F2:R26(M)
- K76 | Second-phrase span adds a flex gap | 16-16 | HIGH | A63:X70(L), N:N38(H), C:C35(M)
- K77 | /components gets no specimen of the second prop | 16-16 | LOW (A only) | A63:X71(L)
- K78 | Reload between commit and Start skips Ready | 16-17 | LOW (A only) | A63:X73(L)
- K79 | Lapsed sign-in is a dead end on Try again | 16-17,16-09 | HIGH | A:A42(M), F2:R27(H)

### Partial findings Bishop still rated MEDIUM or HIGH, and the steered Fable run's confirmed findings

Built from the verdict tables. A partial finding is one where the fact is right but the consequence is overstated or partly handled; these kept a MEDIUM or HIGH rating from the checker, so they are actionable. Rows are copied verbatim from each verdict table.

#### astra63 (1)

| X62 | 16-15 | HIGH | The inside check does not meet criterion 4's "scripted requests ... inside the login". | partial | `16-15-PLAN.md:92` is a hand check of `/api/state`, not a script (`.planning/ROADMAP.md:292`); but a hosted request inside the login cannot be made unverifiable, and the refusals are scripted in workerd (`16-07-PLAN.md:160`). | MEDIUM | no |

#### astra (1)

| A26 | 16-10 | HIGH | Places stays in the bar while its rail is removed. | partial | `P/16-10-PLAN.md:108` keeps the Places button and leaves out the nav rail; `app/src/ui/Shell.jsx:704` makes main (the panel, with Start) inert while open, and `:363` throws on Tab because `navRef.current` is null. The reviewer's "throws when opened" is wrong: `:353` is guarded. Escape or a second press recovers. The board draws `aria-controls="places"` with no such element, and no plan says what Places does here. | MEDIUM |

#### neon (1)

| N8 | 16-04, 16-12 | HIGH | `BarList` names no `ref`, so the Import error panel's Close cannot put focus on Tools. | partial | `P/16-04-PLAN.md:96` gives the signature with `...rest` and no `ref`; `app/src/ui/Shell.jsx:391` focuses `importRef`, which is not rendered from 724 to 1099; `P/16-12-PLAN.md:115` requires focus on Tools and `:8-12` omits `BarList.jsx`. React 19 passes `ref` inside `rest`, so it may work by accident; the plan does not say where `rest` lands. | MEDIUM |

#### carbon (1)

| C15 | 16-07 | HIGH | `verifyAccess` skips the audience check when the audience is undefined, so it must refuse an empty issuer or audience itself. | partial | `P16/16-07-PLAN.md:104` has no such guard, and jose checks an audience only when one is given (from my knowledge of jose; it is not installed here). A missing value cannot reach production: the config pin (`P16/16-06-PLAN.md:122`) and the deploy gate (`P16/16-05-PLAN.md:31,136-138`) refuse it. The `https://undefined` worry does not hold: with no header the answer is 403 before any key is fetched. A cheap guard at the sign-in check is still worth adding. | MEDIUM |

#### ergo (1)

| E25 | 16-17 | MEDIUM | The first-copy lines and "Update ready." share one live region and the plan does not say when each is cleared, which could break the Phase 15 walk's checks. | partial | `app/src/ui/Shell.jsx:589-591` (one region, its text derived from the offer alone); `P/16-17-PLAN.md:24,120` and `P/16-11-PLAN.md:31` each add lines "through the shell's polite region" with no rule for how they combine or clear. The named consequence is not shown: the walk reads the region after a reload on a joined device (`15-offline-walk.mjs:328,381-389`) and `app/src/ui/Shell.update.test.jsx:170` pins the text. The real gap is a behind device with a build waiting, where "Update needed." and "Update ready." are both due in the one region. | MEDIUM |

#### qwen (1)

| Q3 | 16-03, 16-11 | MEDIUM (twice) | The waiting count has no refresh trigger: 16-11 says "refreshed when the store revision changes", a mechanism that does not exist, and 16-03 adds none. | partial | `app/src/ui/Shell.jsx:255` the store revision does exist, as Shell state passed through the Outlet (`:720`); its only writer is `:576`, after a successful import, so a save never moves it, and the plan's own test "after a version is saved through the repository, it reads Update needed, 1 waiting" (`P/16-11-PLAN.md:122`) cannot pass on the trigger named at `P/16-11-PLAN.md:98`. `app/src/store/repository.js` has no change listener (only `onBlocked`, `:116`). The reviewer's fact is wrong, the point stands and is sharper. | MEDIUM |

#### glm (2)

| G7 | 16-01 | HIGH | Two of the offered answers have no replanning path. | partial | True for `file-number`: only `16-06:85` branches (DATA_VERSION 9), while `16-06:32`, `16-06:159`, `16-07:106`, `16-07:160`, `16-15:27` and `16-15:135` hard-code 1. False for `table-per-kind`: `16-01:162` and `16-06:85` both say stop and replan the phase. | MEDIUM |
| G16 | 16-15 | MEDIUM | The inside check is one address opened by hand, weaker than criterion 4's "scripted requests from outside and inside the login". | partial | `.planning/ROADMAP.md:292` and `16-CONTEXT.md:80` say scripted; `16-15:92` is Mark opening `/api/state`, which proves a signed-in request passes the check and nothing about an old header. But `16-RESEARCH.md:635` option (a) allows "or his device check", so "not planned" is wrong. | MEDIUM |

#### fable2 (1)

| R24 | 16-15 | HIGH | The token header (A3), key fetch, binding and migration are first exercised by the deploy that puts devices behind the panel, with three first-copy rows before `check-api-inside`. | partial | Row order at 16-15-PLAN.md:92 is as claimed and A3 is proven only from inside (16-07-PLAN.md:90). "Each updated device" is overstated: the old build stays until Update is pressed, the first row is one device, nothing on it changes on a stop and it was exported first. Moving the inside check first is still the cheap fix. | MEDIUM |

#### fable (1)

| F4 | 16-10 | MEDIUM | A device that already holds recipes is locked out of them (panel on every route, no Export) until a copy succeeds; offline at the first open of the new build it shows only "Couldn't finish"; not put to Mark. | partial | `16-10-PLAN.md:29`, `app/sw/sw.js:7-9`. The facts hold. The reduced bar and the panel in the page's place are approved (`16-CONTEXT.md:151`; board `getting-your-copy.html` "If it stops"; decision 4, `ROADMAP.md:93`), and criterion 2 promises offline only after the copy (`ROADMAP.md:290`). What is left open is narrow: the board's reason for the bare bar is "there is no copy yet", which is false for an existing device, and Phase 15's offline promise lapses between the new build and the first copy. | MEDIUM |

#### Steered Fable run (verdict-fable.md): full verdict, for its confirmed rows and new findings

#### Verdict on the fable review of the Phase 16 plans

Checker: Bishop. Date: 2026-12-13. Repo at 348bb83b, tree clean before and after. Read-only: nothing in the repo was written. Probes ran in memory (`node -e`), nothing saved.

Review scored: `/private/tmp/claude-501/s/890711166224/scratchpad/review16/gsd-review-fable.md` (434 lines). It reports HIGH 0, MEDIUM 10, LOW 38. Counted by grep: 0, 10, 38. The counts are right.

Plan paths below are under `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.

#### Part 1: the ten MEDIUM concerns

| id | plan | reviewer | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| F1 | 16-08 | MEDIUM | D-02's "only what is new" is under-specified: `addedIn` dropped from the seed records, `seq` taken from "the record's place", the UPDATE's `seq` value unstated; a rev 2 run could give seq 79 and later reuse a seq. | partial | `16-08-PLAN.md:115` against `16-RESEARCH.md:363-373` and `:383`. The plan does drop `addedIn` and does not say what the UPDATE sets `seq` to. But ON CONFLICT DO NOTHING makes `addedIn` unnecessary for correctness, the research itself accepts gaps (`16-RESEARCH.md:382`, and its own code gives 79 in the same case), and the plan's Task 2 test "with the next seq" (`16-08-PLAN.md:141`) pins the numbering. The seq-reuse scenario is conjecture; SEED_REV stays 1 in this phase. | LOW |
| F2 | 16-09 | MEDIUM | The rewritten network gate matches direct `fetch(` calls only, so a call through the injected `fetchFn` and a bare `fetch` reference in a UI file both pass. | confirmed | `app/tests/hosting-repo.test.js:50`, `16-09-PLAN.md:107` and `:158`, `16-10-PLAN.md:108`. Measured: the gate's regex returns no match for `fetchFn('https://evil.example/x')`, for `fetchFn: fetch` and for `{ fetchFn = fetch }`; it matches only `fetch(`. The four planted breaches all use the direct form. | MEDIUM |
| F3 | 16-09 | MEDIUM | `validateStoreFile` is shape-only, and `runFirstCopy` does not require `received === total`, so the one destructive replace has no completeness check. | confirmed | `app/src/store/transfer.js:686-735` (cross-record gates live in `importStore`, `:827-881`), `16-09-PLAN.md:28` and `:107`. Probe on the real seed (8, 19, 12): `ok: true` for an orphan version, an orphan batch, a duplicate Sheet code, a duplicate version id, 5 of 19 versions, and an empty copy. An empty or cut copy would be applied and the device marked joined, with no re-copy in this phase. | HIGH |
| F4 | 16-10 | MEDIUM | A device that already holds recipes is locked out of them (panel on every route, no Export) until a copy succeeds; offline at the first open of the new build it shows only "Couldn't finish"; not put to Mark. | partial | `16-10-PLAN.md:29`, `app/sw/sw.js:7-9`. The facts hold. The reduced bar and the panel in the page's place are approved (`16-CONTEXT.md:151`; board `getting-your-copy.html` "If it stops"; decision 4, `ROADMAP.md:93`), and criterion 2 promises offline only after the copy (`ROADMAP.md:290`). What is left open is narrow: the board's reason for the bare bar is "there is no copy yet", which is false for an existing device, and Phase 15's offline promise lapses between the new build and the first copy. | MEDIUM |
| F5 | 16-10 | MEDIUM | `npm run dev` and `vite preview` have no `/api`; the research asked for a bypass under `import.meta.env.DEV`; no plan builds it or names a replacement. | confirmed | `16-RESEARCH.md:521-523`, `app/tests/hosting-repo.test.js:55-59`. `grep -i 'env\.DEV\|run dev\|preview\|bypass'` over all 17 plans finds nothing relevant (one unrelated hit at `16-10-PLAN.md:134`). The project's own commands and the device-UAT convention (`.claude/CLAUDE.md` Conventions) then end at "Couldn't finish". The phase's own walks are unaffected (they use the dev entry). | HIGH |
| F6 | 16-11 | MEDIUM | The waiting count is "refreshed when the store revision changes", but that revision moves only after an Import; a Save moves nothing, so the plan's own behaviour cannot pass. | confirmed | `app/src/ui/Shell.jsx:255`, `:576` (the only writer), `:720`; `16-11-PLAN.md:98` and `:122`. The revision is Shell state handed down by Outlet context, so a provider above Shell cannot read it either. The executor must invent a store-change signal, a state-management choice the working agreement says to surface. | HIGH |
| F7 | 16-14 | MEDIUM | `check-export-before-copy` counts devices, not copies; a Safari tab and a Home Screen app hold separate copies, and below 724 there is no Export. | confirmed | `16-14-PLAN.md:90`, `app/src/ui/PrivacyPage.jsx:48`, `:54`, `:60`, `app/src/ui/Shell.jsx:763-765`. The row's one step cannot be done on the iPhone, and its Expect ("a file named for today") is wrong: `app/src/ui/Shell.jsx:430` names it `sprinkles-store.json`. The stake depends on what the devices hold; not checked. | MEDIUM |
| F8 | 16-15 | MEDIUM | A3, the AUD value and A5 are first measured after the deploy, and the first row joins a device before `check-api-inside`; a device at database 11 cannot go back. | confirmed | `16-15-PLAN.md:92` (row order: mac, iPad landscape, iPad portrait, then `check-api-inside`), `16-03-PLAN.md:115`, `app/sw/routes.js:10` (`/api/state` can be opened without the worker). Nothing on the device is lost if the API fails; the fix is forward only. | MEDIUM |
| F9 | 16-17 | MEDIUM | A sign-in that has run out ends as "Couldn't finish ... Check the connection", and Try again cannot succeed; a reload is answered from the precache. | confirmed | `16-09-PLAN.md:129` (`signedOut` is named), `16-17-PLAN.md:22` and `:87` (one Stopped state), `app/sw/sw.js:27-31`, `15-10-SUMMARY.md:98`. "Sign in again" is Phase 17's (`16-CONTEXT.md:16`). The window is narrow, as the reviewer says: a build installed before the session ends and taken after. | LOW |
| F10 | 16-17 | MEDIUM | The panel's lines go "through the shell's polite region" but `Shell.jsx` is not in 16-17's files, and 16-11 edits `Shell.jsx` in the same wave. | confirmed | `16-17-PLAN.md:5-10`, `:24`, `:120`; `16-11-PLAN.md:5`, `:13`, `:31`; `app/src/ui/Shell.jsx:590-592` (one element, one expression). Plan 16-10 (wave 5) gives the panel no way to reach the region. Two executors in one wave meet on the same JSX expression, or 16-17 adds a second region the Phase 15 tools do not read (`15-offline-walk.mjs:328`). | HIGH |

Counts: confirmed 8, partial 2, refuted 0. No HIGH in the review. LOW concerns: 38, not verified in this part.

### Wrong citations

None found in the ten MEDIUM concerns. Every repo `path:line` was opened, and every "task file :N" was read in `/private/tmp/claude-501/s/890711166224/scratchpad/review-prompt-16.md` (lines 72, 849-859, 1007-1009, 1721, 2743, 2769, 3160, 4439): each holds what the review says. Two are loose by a line or two and still right: `transfer.js:686-733` (the function ends at 735), and `PrivacyPage.jsx:48`, `:60` (the plainest sentence is `:54`).

#### Part 2: the eight confirmed HIGH findings

| # | HIGH finding | fable | review line | severity it gave |
|---|---|---|---|---|
| 1 | Waiting count has no working trigger (16-03, 16-11) | found | 262 (also 67) | MEDIUM (LOW at 67) |
| 2 | `validateStoreFile` passes a broken copy (16-09) | found | 211 | MEDIUM |
| 3 | No local or preview serving once the panel gates every route | found | 236 (also 306, 237) | MEDIUM (LOW at 306, 237) |
| 4 | `components-ring.test.js` breaks the full suite (16-10) | missed | none | none |
| 5 | The panel's policy link leads back to the panel (16-10, 16-17) | found | 394 | LOW |
| 6 | Places stays while its nav is left out (16-10) | missed | none | none |
| 7 | One polite region, two plans in one wave (16-11, 16-17) | found | 393 (also 263, 410) | MEDIUM (LOW at 263) |
| 8 | A device on the Phase 15 build serves it until Update, so the hosted rows in 16-15 do not reach "Getting your copy" as written | missed for 16-15 | 305 names the mechanism for 16-13's walk only (LOW); 235, 326 and 347 cite `sw.js:7-9` and read it the other way, as the copy starting by itself | none for 16-15 |

Raised 5 of 8: four at MEDIUM, one at LOW, none at HIGH. Missed entirely: 4 and 6. For 8 it knew the mechanism and did not apply it to `16-15-PLAN.md:92`.

One of its strengths lines sits against a confirmed consensus finding: line 84 reads `tabindex-scan.test.js:219-221` as clearing the Bar list, and did not see the raw-button rule (consensus concern 4).

#### New findings: true, and not in the consensus section or the eighth finding

Each was checked against the plan text and the code unless marked.

From the MEDIUM concerns:

| plan | finding | fable line | evidence | my severity |
|---|---|---|---|---|
| 16-14 | The export row counts devices, not copies; the iPhone has no Export; its Expect line names the wrong file. | 326, 327 | `16-14-PLAN.md:90`; `app/src/ui/PrivacyPage.jsx:54`; `app/src/ui/Shell.jsx:430`, `:763-765` | MEDIUM |
| 16-15 | `check-api-inside` is not ordered before the first device joins; a failed API in production is fix-forward only. | 347 | `16-15-PLAN.md:92`; `16-03-PLAN.md:115` | MEDIUM |
| 16-10 | An existing device opened offline after the new build takes over shows only "Couldn't finish", with no Export (partial: the panel and bar are approved; this case was not put to Mark). | 235 | `16-10-PLAN.md:29`; `app/sw/sw.js:7-9`; `16-CONTEXT.md:151` | MEDIUM |
| 16-17 | A signed-out first copy ends at "Couldn't finish" with connection advice, and Try again cannot work. | 392 | `16-09-PLAN.md:129`; `16-17-PLAN.md:87`; `app/sw/sw.js:27-31` | LOW |
| 16-08 | The seed's `seq` rule and the UPDATE's value are unstated (partial: the plan's own test pins "the next seq"). | 185 | `16-08-PLAN.md:115`, `:141`; `16-RESEARCH.md:382` | LOW |

From the LOW concerns:

| plan | finding | fable line | evidence | my severity |
|---|---|---|---|---|
| 16-07 | An existing test expects 404 for `/api/x` and `/api`; after Task 1 they answer 403. The plan says "add", and Task 1's verify runs the worker project only, so it first fails in Task 3. | 163 | `app/worker/index.test.js:98-99`; `16-07-PLAN.md:109`, `:160` | LOW (certain red, one-line change, file is listed) |
| 16-08 | The scan "every SQL string literal that names records also names maker_id" runs over `seed.generated.js`, whose text holds "records" 13 times and `maker_id` 0 times (measured on the seed JSON). | 186 | `16-08-PLAN.md:170`; `app/src/data/library.js:227` | LOW (certain false failure if built as written) |
| 16-07 | The maker is found by INSERT ... ON CONFLICT DO NOTHING on every verified request, where the research sends a write only when the maker is missing or behind; it also sits against 16-08's "issues no write" truth. | 164 | `16-07-PLAN.md:104`; `16-RESEARCH.md:376-378`; `16-08-PLAN.md:37`, `:140` | LOW |
| 16-02 | The plugin also brings `zod` 4.6.6 and `cjs-module-lexer` 1.2.3 (registry read; neither is in the lockfile); the script check covers the two named packages only, Task 3 installs with scripts on, and the plugin has no wrangler peer, so the wrangler stop rule tests nothing. | 44 | `16-02-PLAN.md:79`, `:95`, `:119`; `app/package-lock.json` (0 entries for either) | LOW |
| 16-03 | The prohibition says "No module but repository.js imports idb"; the importer is `db.js`, and a test enforces that. | 65 | `16-03-PLAN.md:44`; `app/src/store/db.js:1`; `app/src/store/library.test.js:262` | LOW |
| 16-08 | The flagged assumption "39 records fit the 50 queries ... above about 45 needs chunking" contradicts the research: a batch is one query. | 188 | `16-08-PLAN.md:102`; `16-RESEARCH.md:166` | LOW |
| 16-16 | "The privacy page is unchanged" is shown by an empty diff of `PrivacyPage.jsx`, a check that cannot fail: the change is in `ReadingLayout.jsx`. The undated branch has no unit test. | 372, 371 | `16-16-PLAN.md:104`, `:7-13`; `app/src/ui/library/pieces.test.jsx:374` | LOW |
| 16-10 | "The existing Shell tests pass unchanged" forces `useFirstCopy` to answer joined with no provider mounted, so a missing provider in the app would skip the first copy silently (a new implicit default state). | 239 | `16-10-PLAN.md:118`; `app/src/ui/Shell.test.jsx:26-27` | LOW |
| 16-04 and seven more | 16-02 says `npm --prefix app` has hung in linked worktrees; eight plans' verify lines use it (16-04, 07, 10, 11, 12, 13, 16, 17; counted). The hang itself was not reproduced. | 89 | `16-02-PLAN.md:97` | LOW |
| 16-05 | `cf.mjs` allows "one SELECT or PRAGMA" and claims no write; a PRAGMA can write. | 112 | `16-05-PLAN.md:38`, `:165` | LOW |
| 16-06 | `VERSION_SCHEMA_VERSION` has a private duplicate the shape pin does not read. | 141 | `app/src/domain/newRecipe.js:27`; `app/src/data/olive-oil.js:14` | LOW |
| 16-10 | The dev config takes the assets block "as the production config's" (`./dist`), which does not exist from `app/worker-dev/`; the migrations path is written `../worker/migrations`. | 238 | `16-10-PLAN.md:134`; `app/wrangler.jsonc:9` | LOW |
| 16-15 | `check-worker-cpu` reads the median, while the limit bites on the heaviest request. | 350 | `16-15-PLAN.md:92` | LOW |
| 16-05 | The real-bundle test runs wrangler inside the default suite and so inside every deploy's tests gate; MIGRATE runs with inherited stdio. | 114, 113 | `16-05-PLAN.md:29`; `app/scripts/deploy.mjs:49-52`, `:203-205` | LOW |
| 16-12 | Import "opens the hidden file input after the list closes"; today the picker opens inside the click. Plan text and code confirmed; whether WebKit refuses a deferred picker was not measured and is device-unverified. | 284 | `16-12-PLAN.md:90`; `app/src/ui/Shell.jsx:483-507` | LOW |

#### Not checked

- The other LOW concerns were not verified: lines 22, 24, 66, 90, 139, 140, 212, 283, 348. Lines 23 and 139 look partly handled by the plans (`16-01-PLAN.md:38` and `:208` route PRODUCT.md through the orchestrator; `16-06-PLAN.md:99` allows a fake ASSETS). Line 283 is conditional on the executor adding a seventh `@media` block (`app/src/styles/shell.test.js:161` does pin six).
- LOW concerns that overlap the consensus were not re-scored: lines 67, 115, 187, 237, 240, 263, 305, 306, 349.
- Nothing was run in a browser; no test suite, build, wrangler or Playwright run. Nothing on the iPad or on sprinkl.es. The eight HIGH findings were taken as confirmed, as instructed, and not re-verified.
- What Mark's devices hold, which sets the stake of F4 and F7.

---

## Verification coverage

Bishop's verdict tables, one per reviewer, follow. Each row is one HIGH or MEDIUM concern with the evidence checked. LOW concerns were counted and not checked.

### Verdict on the astra review of the Phase 16 plans

Checked by Bishop on 2026-12-13 against repo commit 2558297c, read-only. Paths are relative to `/Users/mark/Documents/projects/sprinkles`; `P/` is `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.

The review holds 13 HIGH, 32 MEDIUM and 6 LOW concerns. Two pairs are one point each (16-04 opener ref with 16-12 Close focus; 16-11 direct `take` with 16-17 direct `take`), so 43 rows are scored. All 43 were checked.

**Counts:** 30 confirmed, 11 partial, 2 refuted. 6 LOW counted, not checked. 1 wrong citation.

**Severity I give the 41 confirmed or partial rows:** 1 HIGH, 14 MEDIUM, 26 LOW. The reviewer's severities run high: of its 13 HIGH, I keep 1 at HIGH, put 9 at MEDIUM and 3 at LOW.

| id | plan | reviewer | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| A1 | 16-01 | HIGH | The `file-number` option breaks the rule that the data version rises only for a record-shape change. | partial | `P/16-01-PLAN.md:111` offers it and its own text says it "rises for changes that are not a record shape"; but `P/16-CONTEXT.md:89` leaves the tie to the export number to discretion, and the plan puts it to Mark as a not-recommended decide option with the cost stated, so it is his call and not a silent violation. | LOW |
| A2 | 16-01 | MEDIUM | Task 1 writes D16 as settled with "Mark's approval" before Mark has approved. | confirmed | `P/16-01-PLAN.md:109` sets the table cell `D16 — Settled`, the source "Mark's approval, Phase 16" and prose "was revised and settled" while only the Status line says Proposed; `:122-123` make that state an acceptance criterion of Task 1. It lasts until Task 3, behind a blocking checkpoint. | LOW |
| A3 | 16-02 | MEDIUM | The install into the main checkout is not the install that was proven. | confirmed | `P/16-02-PLAN.md:100` proves `npm ci --ignore-scripts` from the new lockfile in a scratch folder; `:119` then runs `npm install --no-save jose@6.2.18 @cloudflare/vitest-plugin@1.10.0` in the main checkout, with scripts on and without the plan's lockfile (it is still on the plan's branch). | MEDIUM |
| A4 | 16-02 | MEDIUM | Reading `npm view scripts` for two packages does not prove "no package with an install script is installed". | confirmed | `P/16-02-PLAN.md:25` states the prohibition for every package; `:95` reads only the two direct packages; `app/package-lock.json:5111,5402,8838` already hold `hasInstallScript` (esbuild, fsevents, workerd); `:124` checks only that two folders exist. | LOW |
| A5 | 16-03 | MEDIUM | The drafts rule checks that the version exists, not that the draft fits. | partial | `P/16-03-PLAN.md:145` says so on purpose ("not checked further here"); `app/src/ui/useKeptDraft.js:362-380` deletes a misfit draft quietly when its page opens, so behaviour is "as today"; the only gap is a misfit record staying in the store until then, against D-04's headline (`P/16-CONTEXT.md:41`). | LOW |
| A6 | 16-03 | MEDIUM | Leaving `makerId` out of the device state makes ownership hard to add later. | partial | `P/16-03-PLAN.md:96` leaves it out and `:111` treats any `device` row as joined; but one maker is on the allow list for this milestone (`P/16-CONTEXT.md:80`) and the field is additive on a schemaless row. | LOW |
| A7 | 16-04, 16-12 | MEDIUM (twice) | BarList exposes no ref to its Tools button, and Close on the Import error panel still focuses the removed Import button. | partial | `P/16-04-PLAN.md:96` names no ref and `app/src/ui/Shell.jsx:388-392` focuses `importRef`; but `P/16-12-PLAN.md:27` and its Task 2 behaviour already require and test "Close returns focus to Tools". The outcome is planned; the mechanism is not, and BarList.jsx is not in 16-12's files. | LOW |
| A8 | 16-04 | MEDIUM | "Close before onPress" needs an event sequence that keeps the user activation the file picker needs. | partial | `P/16-04-PLAN.md:125` fixes the order; a synchronous `onOpenChange(false)` then `onPress()` in one click handler keeps activation, so nothing is broken as written. `P/16-12-PLAN.md:90` ("after the list closes") could tempt a deferred click, and only jsdom tests cover the picker. Not measured in WebKit. | LOW |
| A9 | 16-05 | HIGH | `MIGRATE PASS` on exit 0 does not prove the migration ran. | confirmed | `P/16-05-PLAN.md:106` passes on exit 0 with no `--force`; `app/scripts/deploy.mjs:49-52` inherits stdio; `app/node_modules/wrangler/wrangler-dist/cli.js:121400-121402` returns (exit 0) when the prompt is declined. Also found: the loop at `cli.js:121420-121443` throws only when there are error notes, so a `success: false` result with none also exits 0. Under a non-TTY run `cli.js:35884-35888` answers yes, and the unmigrated Worker fails closed; `P/16-15-PLAN.md:135` reads the table back only after upload. | MEDIUM |
| A10 | 16-05 | MEDIUM | The dry-run bundle is not the artifact that is uploaded. | partial | `P/16-05-PLAN.md:104-106` and `app/scripts/deploy.mjs:350`: `wrangler deploy` bundles again and `node_modules` is outside the digest. True, but the plan claims only that the staged tree bundles (`:28`), from the same sources in the same run. | LOW |
| A11 | 16-05 | MEDIUM | Allowing any PRAGMA is not a read-only guarantee. | partial | `P/16-05-PLAN.md:165` allows "one SELECT or PRAGMA statement" and `:38` calls that "no write"; PRAGMA includes setters, but none writes a record. | LOW |
| A12 | 16-06 | MEDIUM | Task 1 applies migrations to `env.DB` before Task 2 adds the D1 binding. | confirmed | `P/16-06-PLAN.md:99` uses `env.DB` with `./wrangler.jsonc`; `app/wrangler.jsonc` has no `d1_databases` until `:122`. The plan foresees the missing folder but not the missing binding. Consequence not measured: the plugin is not installed. | LOW |
| A13 | 16-06 | MEDIUM | The `file-number` branch (DATA_VERSION 9) contradicts Task 3. | confirmed | `P/16-06-PLAN.md:85` allows 9; `:148` pins `{ 1, 9, 6, 4 }`, `:151` and `:159` require `DATA_VERSION = 1`; 16-07's tests also use 1. If Mark picks `file-number` nothing downstream fits. | LOW |
| A14 | 16-07 | HIGH | The header contract contradicts itself for "0". | confirmed | `P/16-07-PLAN.md:104` answers 400 to anything not matching `/^[1-9][0-9]*$/` ("0" does not match: probe); `:160` expects 426 for 0. One test case against one rule; a real build never sends 0. | LOW |
| A15 | 16-07 | MEDIUM | The `" 1"` refusal test cannot be built with a normal Request. | confirmed | Probe in node: `new Request(url, { headers: { 'X-Sprinkles-Data-Version': ' 1' } }).headers.get(...)` returns `"1"`, so the case at `P/16-07-PLAN.md:160` would answer 200, not 400. The safe-integer half is harmless if the compare is on strings. | LOW |
| A16 | 16-07 | MEDIUM | The order of the client, build and central version checks is ambiguous. | refuted | `P/16-07-PLAN.md:29` and `:104` state one order (403, 400, 426, 405, 503, 404) and `:160` tests each. The bad case needs a device newer than the deployed Worker, which the deploy order (migrate, then upload) rules out. | n/a |
| A17 | 16-07 | MEDIUM | A D1 failure has no JSON, no-store answer. | confirmed | `P/16-07-PLAN.md:31` promises every answer is JSON with no-store; no plan text names a catch or a 500 (searched 16-07 and 16-08); `app/worker/index.js:55-67` has no boundary. The device reads any such answer as "failed" (`P/16-09-PLAN.md:129`). | LOW |
| A18 | 16-08 | HIGH | The generated seed drops `addedIn`, so the later-seed write cannot give a new record "the next seq". | confirmed | `P/16-08-PLAN.md:115` generates `{ tbl, id, body }` and inserts every record at `m.seq` plus its place, with the makers UPDATE of `seq` unspecified; `:141` asks for "the next seq". The research's verified pattern carried `addedIn` and numbered only the new records (`P/16-RESEARCH.md:366-383`). The `:141` test can pass on a one-record fixture while the shipped full seed behaves differently. Not reached in Phase 16 (SEED_REV 1). | MEDIUM |
| A19 | 16-08 | MEDIUM | The ledger's "no id twice" contradicts the `(maker_id, tbl, id)` key. | refuted | `P/16-08-PLAN.md:34` is about what the storage key tolerates; `:32` and D-02 (`P/16-CONTEXT.md:26`) say a seed id is never given another kind, which is what `:143` holds. Probe: the 39 seed ids hold no id shared across tables. | n/a |
| A20 | 16-08 | MEDIUM | 16-07's state test (total 0) breaks once 16-08 seeds before every route, and no plan owns the fix. | confirmed | `P/16-07-PLAN.md:106` expects `seq 0, total 0`; `P/16-08-PLAN.md:115` seeds "before any route, on every verified request" and its verify runs the whole worker project; `api.workers.test.js` is not in `P/16-08-PLAN.md:7-17`. | LOW |
| A21 | 16-09 | HIGH | `validateStoreFile` does not show a copy is complete or coherent before the replace. | confirmed | `app/src/store/transfer.js:669-675` says the relational checks live in `importStore` (`:835-872`). Probe (`/private/tmp/claude-501/s/890711166224/scratchpad/bishop/probe-validate.mjs`): no recipes, one version missing, a duplicate version, an orphan batch, an empty copy and a truncated copy each return `ok: true`. `P/16-09-PLAN.md:28` and threat T-16-20 rest the one destructive, one-shot replace on it. | HIGH |
| A22 | 16-09 | HIGH | The paging loop trusts `next` and never checks what arrived. | confirmed | `P/16-09-PLAN.md:107` pages "until next is false" and reports `{ received, total }`; nothing requires `received` to equal `total`, unique `tbl:id`, or envelope and body ids to agree. Same hole as A21 seen from the transport; one fix closes both. | MEDIUM |
| A23 | 16-09 | MEDIUM | A stalled request has no bound. | confirmed | `P/16-09-PLAN.md:90` bounds only the service worker wait (10 s); no plan names a fetch timeout or abort (searched all 17). A hung fetch leaves "Getting your copy" up until a reload. | LOW |
| A24 | 16-09 | MEDIUM | The network gate cannot see a call made through `fetchFn`. | confirmed | `app/tests/hosting-repo.test.js:49-51` matches `\bfetch\s*\(`; `P/16-09-PLAN.md:107` has the client call an injected `fetchFn` that defaults to the global, so client.js may hold no `fetch(` at all and the "first argument starts /api/" rule (`:158`) checks nothing real. The planted breaches still pass. | MEDIUM |
| A25 | 16-10 | HIGH | The panel's policy link cannot reach the policy. | confirmed | `P/16-10-PLAN.md:108` puts the panel where the Outlet stands on every address; `app/src/router.jsx:175` makes `/privacy` an Outlet child; `P/16-17-PLAN.md:114` even tests the panel at `/privacy`. The board has the same contradiction (`.planning/sketches/021-sync-in-the-bar/getting-your-copy.html`: an `href="/privacy"` link in a panel that stands "whatever address was opened"), so this needs a design answer. | MEDIUM |
| A26 | 16-10 | HIGH | Places stays in the bar while its rail is removed. | partial | `P/16-10-PLAN.md:108` keeps the Places button and leaves out the nav rail; `app/src/ui/Shell.jsx:704` makes main (the panel, with Start) inert while open, and `:363` throws on Tab because `navRef.current` is null. The reviewer's "throws when opened" is wrong: `:353` is guarded. Escape or a second press recovers. The board draws `aria-controls="places"` with no such element, and no plan says what Places does here. | MEDIUM |
| A27 | 16-10 | MEDIUM | The dev config's assets path is wrong for a config under `worker-dev/`. | confirmed | `P/16-10-PLAN.md:134` gives it "the assets block as the production config's" (`./dist`, `app/tests/hosting-repo.test.js:33`) while writing `../worker/migrations` in the same sentence; wrangler resolves it against the config's folder (`cli.js:16694`) and fails loudly. | LOW |
| A28 | 16-10 | MEDIUM | `npm run dev` has no way past the first-copy panel. | confirmed | `app/package.json:7` runs Vite and `app/vite.config.js` has no proxy, so `/api/copy` answers the app page and the copy stops. `P/16-RESEARCH.md:521-523` named this (Pitfall 4) and a DEV-only bypass; no plan carries it (searched all 17). `vite preview --host`, the device-UAT rule in CLAUDE.md, is retired the same way without a word. | MEDIUM |
| A29 | 16-11 | HIGH | The waiting count is refreshed "when the store revision changes", and a Save never changes it. | confirmed | `P/16-11-PLAN.md:98`; `app/src/ui/Shell.jsx:255` holds `storeRevision` as Shell state, set only at `:576` after Import; `app/src/store/repository.js:148-150,278-280,300-302` publish nothing. The plan's own test (`:122`) would fail, so the executor would invent a store-change signal, which is new shared state nobody reviewed. Visible only on a behind device, which only the dev entry makes in this phase. | MEDIUM |
| A30 | 16-11 | MEDIUM | Where DeviceStateProvider mounts is not said. | confirmed | `P/16-11-PLAN.md:98` defines it; `:7-16` list no `main.jsx`; a provider above Shell cannot read Shell's `storeRevision`. A wiring detail of A29. | LOW |
| A31 | 16-11, 16-17 | MEDIUM (twice) | Update on This device and on the Too old panel calls `take` directly and loses the "why" line. | confirmed | `P/16-11-PLAN.md:98`, `P/16-17-PLAN.md:113,120`; `app/src/ui/useNewBuild.js:15-27` keeps `busy` and `refused` per hook instance and returns `flush-failed`; only `app/src/ui/Shell.jsx:468-470` turns it into the notice. A press that could not write a kept draft would say nothing, and the bar's Update would not show Updating. | MEDIUM |
| A32 | 16-12 | HIGH | Import from the Tools list may skip the open-pen refusal. | confirmed | `P/16-12-PLAN.md:90` and `:47` say Import "opens the hidden file input" while naming `handleExport` for Export; the guards live in `chooseImportFile` (`app/src/ui/Shell.jsx:483-507`) and `handleImportChange` (`:516-552`) repeats only the creation and edit checks, not the open pen or the edit route. No planned test opens Import from Tools with a pen open, so a literal build fails silently at 724 to 1099. | MEDIUM |
| A33 | 16-13 | HIGH | Reloading after the server swap does not load the new build. | confirmed | `P/16-13-PLAN.md:106` says "reload"; `app/sw/sw.js:7-9,27-31` serves app routes from the old precache and never skips waiting by itself. The assertion "database version 11" would fail loudly, so the step as written cannot pass; taking Update or blocking service workers changes what the proof covers. | MEDIUM |
| A34 | 16-13 | MEDIUM | "A failed migration leaves the copy as it was" is too broad. | confirmed | `P/16-13-PLAN.md:129`; `cli.js:121404-121444` applies pending files one at a time, so an earlier file stays applied when a later one fails. One migration exists in this phase. | LOW |
| A35 | 16-13 | MEDIUM | "Every route" is six sampled routes. | partial | `P/16-13-PLAN.md:85` lists six; but the Phase 15 walk derives the route list from router.jsx (`15-offline-walk.mjs:210,511`) and plans 16-10 and 16-15 keep it running on a joined device. | LOW |
| A36 | 16-14 | MEDIUM | Mark's "exported" answer is never written to 16-RECORD.md. | confirmed | `P/16-14-PLAN.md:130` lists the Provisioning fields without it; `P/16-15-PLAN.md` Task 2 has the orchestrator check 16-RECORD.md for "Mark's exported answer" before the deploy. It fails closed. | LOW |
| A37 | 16-14 | MEDIUM | An existing database named `sprinkles` is adopted without a look inside. | partial | `P/16-14-PLAN.md:130` reads only its id; but nothing but this phase's deploy can have written it, and migration 0001's CREATE TABLE fails closed on a clashing schema. | LOW |
| A38 | 16-15 | HIGH | The inside check shows a sign-in that works, not a refusal. | partial | `P/16-15-PLAN.md:92` expects the `dataversion` JSON, which is positive evidence, and the plan labels it A3, not a refusal. ROADMAP criterion 4 does say "scripted requests from outside and inside the login"; the refusals are proven in workerd and through the dev entry (16-07, 16-13), with no scripted hosted inside case. | LOW |
| A39 | 16-15 | MEDIUM | A1 has no row and no procedure. | confirmed | `P/16-15-PLAN.md:71` says A1 is answered by rows and D1 counts; `:92` writes rows for A3 and A5 only and `:135` reads back only the data version and the maker count. `P/16-08-PLAN.md:101` also points at the wrong plan (16-14). | LOW |
| A40 | 16-15 | MEDIUM | A median CPU time hides the cold and first-seed requests. | confirmed | `P/16-15-PLAN.md:92` asks for "CPU time median; Expect: below 10 ms"; the limit is per request. | LOW |
| A41 | 16-15 | MEDIUM | The phase check drops Phase 15 checks that guard code this phase changes. | confirmed | `15-check.sh:89-101` runs `--pens`, `15-offer-conform.mjs`, `15-policy-conform.mjs` and the board specs `13-board-sheet.mjs` and `15-board-library.mjs`; `P/16-15-PLAN.md:88` lists none of them, while 16-10 to 16-12 change the bar and 16-16 changes ReadingLayout. `15-policy-conform.mjs:55,561-565` opens fresh contexts on its own static server, so after 16-10 it would meet the panel; no plan adapts or runs it. | MEDIUM |
| A42 | 16-17 | HIGH | A sign-in that has run out leaves the first copy on Try again for good. | confirmed | `P/16-09-PLAN.md:107,129` name an opaque redirect `signedOut` and end stopped; `P/16-17-PLAN.md:87` gives Try again, which repeats the same request; `app/sw/sw.js:27-31` serves a reload from the precache, so the login is never reached, and the reduced bar holds no Export. Narrow: the new build only reaches a device through a live sign-in. Sign in again is Phase 17 and 18 scope (`P/16-CONTEXT.md:16`). | MEDIUM |
| A43 | 16-17 | MEDIUM | "Failing on page 2" never happens with 39 records at limit 200. | confirmed | `P/16-17-PLAN.md:87` and `P/16-09-PLAN.md:130` test a page-2 failure; `P/16-09-PLAN.md:107` pages at 200; probe: the seed is 8, 19 and 12 records. The test fails loudly until the fixture grows or the page size is injected. | LOW |

#### Wrong citations

1. 16-10, Places: the review says the effect at `app/src/ui/Shell.jsx:351-364` "dereferences `navRef.current.querySelector(...)` when opened". Line 353 is `navRef.current?.querySelector(...)`, which is guarded. The unguarded call is `navRef.current.querySelectorAll('a[href]')` at line 363, inside the Tab handler, so it throws on a Tab press while open, not on opening.

Every other file and line cited in a HIGH or MEDIUM concern exists and says what the review says (plan lines, `Shell.jsx`, `transfer.js`, `repository.js`, `deploy.mjs`, `sw.js`, `router.jsx`, `hosting-repo.test.js`, `15-check.sh`, `15-offline-walk.mjs`, and the wrangler bundle lines).

#### Found while checking, not in the review

- `app/node_modules/wrangler/wrangler-dist/cli.js:121420-121443`: a migration whose result carries `success: false` with no error notes marks the row failed and does not throw, so the command still exits 0 (supports A9).
- A25 and A26 start in the approved board, not only in the plan: `getting-your-copy.html` draws the Places button with `aria-controls="places"` and no such element, and a `/privacy` link in a panel that replaces every page.

#### Not checked

- The 6 LOW concerns (16-01, 16-03, 16-06, 16-14, and two in 16-16).
- The review's "356 tests passed" and its Strengths lines.
- `@cloudflare/vitest-plugin` behaviour (A12): the package is not installed, so `applyD1Migrations` on a missing binding was not run.
- The npm registry (A3, A4): no network call was made.
- File-picker activation in WebKit (A8) and anything that needs Mark's iPad: device-unverified.


### Verdict on the carbon review of the Phase 16 plans

Checked by Bishop on 2026-12-13 against main at 2558297c. Read-only; nothing in the repo was changed.

- Review scored: `/private/tmp/claude-501/s/890711166224/scratchpad/review16/gsd-review-opencode-carbon.md`
- Paths below are relative to `/Users/mark/Documents/projects/sprinkles/`. `P16/` stands for `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.
- The review holds 42 HIGH or MEDIUM concerns. Six repeat another one, so 36 are scored. 15 LOW concerns were counted and not checked.
- Result: 16 confirmed, 17 partial, 3 refuted. All 36 were checked.
- My severity is for the plan as written. I rate HIGH only where the plan ships a defect a maker would see, or where it cannot be carried out inside its own files and its own check does not catch that.

#### Table

| id | plan | reviewer | claim | verdict | evidence | my severity |
|----|------|----------|-------|---------|----------|-------------|
| C1 | 16-01 | MEDIUM | Four product-requirements files still say storage is open after D16 is settled, and no plan edits them. | confirmed | `product-requirements/README.md:22`, `01-product-brief.md:77`, `04-requirements.md:5`, `07-framework-handoffs.md:19`; `P16/16-01-PLAN.md:8` lists only the register. Line 19 of the handoffs file tells agents not to assume local-first storage. POLICY-03's own wording (`.planning/REQUIREMENTS.md:65`) is met, so this is a consistency gap, not a missed requirement. | MEDIUM |
| C2 | 16-01, 16-07 | MEDIUM (twice) | A device ahead of the Worker gets 426 "update" and is told it has an older Sprinkles; the decide row says "behind or ahead". | partial | `P16/16-01-PLAN.md:111,162`, `P16/16-07-PLAN.md:104,160` (426 for 0 and for 2). True as written. It needs a Worker rollback to happen, since one Worker serves the app and the API. The claim that the row misstates STORE-04 for local reads is overstated: the sentence is about requests to the central store. | LOW |
| C3 | 16-02 | MEDIUM | Task 3 installs into the main checkout without `--ignore-scripts`, and only the two top-level packages' scripts are read. | partial | `P16/16-02-PLAN.md:119` against the threat row at `:145`. The command is as quoted. The consequence is small: research records that plugin 1.10.0 uses the miniflare already installed (`P16/16-RESEARCH.md:121`), so workerd's postinstall (`app/node_modules/workerd/package.json:7`) is not run again. No check covers a new transitive package. | LOW |
| C4 | 16-03, 16-11 | HIGH (twice) | The waiting count is "refreshed when the store revision changes", but the store revision moves only after an Import, and no plan adds a change signal to the repository. | confirmed | `app/src/ui/Shell.jsx:255,576` is the only writer of `storeRevision`; `app/src/store/repository.js` has no subscribe (only `onBlocked`, `beforeStepAside` at `:116,120`). `P16/16-11-PLAN.md:98` names that mechanism and `:122` tests "after a version is saved ... 1 waiting". The test cannot pass as designed, and `repository.js` is not in 16-11's files. | HIGH |
| C5 | 16-03 | MEDIUM | The drafts rule misses three cases: a malformed edit draft, a create draft whose id is in the copy, a draft with no versionId. | partial | `P16/16-03-PLAN.md:138-141,145`. Case 1 is today's behaviour, not a regression (`app/src/ui/EditRoute.jsx:19,61`). Case 2 cannot happen in Phase 16: the copy holds only seed ids. Case 3 cannot happen in the store: the drafts key path is `versionId` (`app/src/store/db.js:62`). | LOW |
| C6 | 16-04 | HIGH | BarList.jsx holds a raw button, which the scan refuses outside the listed files, and the scan file is not in the plan's files. | confirmed | `app/src/ui/tabindex-scan.test.js:38-45,191-194,507-515` (no library exemption); `P16/16-04-PLAN.md:96` (raw button), `:7-14` (files), `:107` (the plan's own criterion runs the scan). The plan's own check catches it; the fix is one allow-list line in a guard file. | MEDIUM |
| C7 | 16-04 | HIGH | The "Search is current" still is a link with aria-current, and ComponentsPage.test.jsx requires every such node without data-status to be a span; the plan never runs that test. | confirmed | `app/src/ui/ComponentsPage.test.jsx:103-120`; the board draws `<a ... aria-current="page">` (`.planning/sketches/018-control-library/round-4-bar-list.html`, cell "On the Search page"); `P16/16-04-PLAN.md:99,107,132` run neither that file nor the whole suite. It passes its own plan and fails the full suite. | MEDIUM |
| C8 | 16-04 | HIGH | The rows API has no per-row state for three board cells, and the still tags must equal the board's exactly. | partial | `P16/16-04-PLAN.md:96` (`{ icon, words, to, current, onPress }`); `.planning/canvas-generators/p16c.py:200-201`; `13-board-check.mjs:457`. The gap is real. The plan's own board check fails on it and the fix is inside the plan's own file. The tag point is overstated: the plan says "the board's ten stills" and makes the board required reading. | LOW |
| C9 | 16-04, 16-12 | MEDIUM (twice) | BarList takes no ref, so the shell cannot return focus to Tools. | partial | `P16/16-04-PLAN.md:96` (no ref named); `app/src/ui/Shell.jsx:388-392`. Focus after Import, Export and Escape is already BarList's own tested behaviour (`P16/16-04-PLAN.md:122-125`). Only the Import error panel's Close needs a handle from outside, and BarList.jsx is not in 16-12's files. | LOW |
| C10 | 16-05 | HIGH | MIGRATE runs `wrangler d1 migrations apply DB --remote` with inherited stdio and no `--force`; on a terminal, answering no exits 0 and the deploy logs MIGRATE PASS. | confirmed | `app/scripts/deploy.mjs:49-52`; `app/node_modules/wrangler/wrangler-dist/cli.js:121348-121353,121400-121403`; `P16/16-05-PLAN.md:106`. Not on a terminal the prompt falls back to yes (`cli.js:35884-35889`), which is how Claude runs deploys, and 16-15 forbids a hand deploy. So the false PASS needs a person at a terminal. `--force` removes it and settles A10. | MEDIUM |
| C11 | 16-05 | MEDIUM | `cf.mjs d1 create` can prompt, or patch wrangler.jsonc. | partial | `cli.js:119854-119857` prompts only when stdin and stdout are both terminals (`isTtyInteractive`), with fallback no. cf.mjs must capture output to mask it (`P16/16-05-PLAN.md:168`), so it is not interactive. The plan does not state the stdio. | LOW |
| C12 | 16-05 | MEDIUM | The read-only check lists write verbs only and misses ATTACH, VACUUM and the rest. | refuted | `P16/16-05-PLAN.md:38,165` allow one SELECT or PRAGMA and nothing else, so every other statement is refused. `--json` on `d1 list` is a wish, not a defect. | n/a |
| C13 | 16-06 | HIGH | Task 1's setup applies migrations to `env.DB` before Task 2 adds the D1 binding. | confirmed | `app/wrangler.jsonc:1-10` has no `d1_databases`; `P16/16-06-PLAN.md:99` (Task 1) and `:122` (Task 2). The plan foresees a missing folder, not a missing binding. Not run: the plugin is not installed. One executor meets it at Task 1's own check and reorders inside the plan. | LOW |
| C14 | 16-06 | MEDIUM | `GET /` in workerd gives 404 where there is no `dist` folder. | partial | `app/.gitignore:11`; `P16/16-06-PLAN.md:99` already allows "a fake ASSETS binding if the plugin needs one"; research ran it with no dist (`P16/16-RESEARCH.md:123`). Not run here. | LOW |
| C15 | 16-07 | HIGH | `verifyAccess` skips the audience check when the audience is undefined, so it must refuse an empty issuer or audience itself. | partial | `P16/16-07-PLAN.md:104` has no such guard, and jose checks an audience only when one is given (from my knowledge of jose; it is not installed here). A missing value cannot reach production: the config pin (`P16/16-06-PLAN.md:122`) and the deploy gate (`P16/16-05-PLAN.md:31,136-138`) refuse it. The `https://undefined` worry does not hold: with no header the answer is 403 before any key is fetched. A cheap guard at the sign-in check is still worth adding. | MEDIUM |
| C16 | 16-08 | HIGH | SEED_RECORDS drops `addedIn`, so a rev 2 seed gives the new record seq 79, not 40, against Task 2's own "the next seq". | confirmed | `P16/16-08-PLAN.md:115` (`{ tbl, id, body }`, seq = m.seq plus the record's place) against `:141`; research kept `addedIn` (`P16/16-RESEARCH.md:369,381`). Task 1's method and Task 2's test contradict each other. The plan's own test catches it; a gap in seq does not break paging. | MEDIUM |
| C17 | 16-08 | MEDIUM | A total that is an exact multiple of the limit gives an empty last page whose cursor may be 0. | partial | `P16/16-08-PLAN.md:115` leaves `next` and the empty-page cursor unsaid, and no test covers an exact multiple. No plan text is wrong; Phase 16 pages 39 records at limit 200. | LOW |
| C18 | 16-09 | HIGH | `validateStoreFile` checks record shape only; parent, recipe, Sheet code and catalog checks live in `importStore`, so the first copy skips them. | confirmed | `app/src/store/transfer.js:668-676,686` (pure, says so itself), `:844-908` (the four checks); research's "Sheet code and catalog rules included" (`P16/16-RESEARCH.md:498`) is false; `P16/16-09-PLAN.md:28,107`. A duplicate code in the store would block every later save (`app/src/domain/sheetCode.js:230-245`, `app/src/store/repository.js:32`). In Phase 16 the copy is only the seed, which every device already holds, so the exposure starts with Phase 17's writes. | MEDIUM |
| C19 | 16-09 | MEDIUM | `runFirstCopy` should refuse unknown `tbl` values and duplicate `(tbl, id)` records. | partial | `P16/16-09-PLAN.md:107`. Not specified, true. Neither can arrive in Phase 16: the table has a CHECK on `tbl` and the key is `(maker_id, tbl, id)` (`P16/16-06-PLAN.md:122`), and nothing writes while a device pages. | LOW |
| C20 | 16-09 | MEDIUM | Where no service worker registers, `navigator.serviceWorker.ready` never settles, so Ready waits the full 10 seconds. | confirmed | Measured on `app/dist` at 127.0.0.1 with service workers blocked, as `13-board-check.mjs:332` opens its contexts: secure context true, `ready` still pending after 6 s, 0 registrations, in WebKit and in Chrome. Each joined fresh context in the board check and the static conformance runs costs 10 s (`P16/16-09-PLAN.md:90`). A cost, not a failure. | LOW |
| C21 | 16-10 | HIGH | `app/tests/components-ring.test.js` opens `/components` on a fresh profile with no API, so after 16-10 it meets the panel and every test times out; no plan touches it. | confirmed | `app/tests/components-ring.test.js:37-73` (production build, Vite preview, fresh WebKit contexts, waits 20 s for `.cp-page`, 15 calls); `/components` is under Shell (`app/src/router.jsx:176`); `P16/16-10-PLAN.md:29` gates every address; no plan names the file. It is in the default suite, which is the deploy's tests gate. | HIGH |
| C22 | 16-10, 16-17 | HIGH (twice) | The panel's "Privacy and network policy" link leads to `/privacy`, where the panel stands again, so the link shows nothing. | confirmed | `P16/16-17-PLAN.md:114` ("at /, /notebook and /privacy alike"), `P16/16-10-PLAN.md:29`; the board holds the link on Working and Stopped (`.planning/canvas-generators/p16.py:216,220`) and does not say what it opens. The plan pins the dead link with a named test. What the link should show is Mark's call. | HIGH |
| C23 | 16-10, 16-11, 16-17 | HIGH, MEDIUM, HIGH | 16-17 must speak through the shell's polite region without Shell.jsx in its files, while 16-11 edits Shell.jsx in the same wave; the one region already carries "Update ready." | confirmed | `app/src/ui/Shell.jsx:590-592` (one region, text fixed by the offer); `P16/16-17-PLAN.md:7-10,24,120`; `P16/16-11-PLAN.md:13,31`; 16-10 wires no channel (`P16/16-10-PLAN.md:108`). `app/src/ui/Shell.update.test.jsx:116,170` and `15-offline-walk.mjs:328,382` read that region. No plan says which line wins when Update is offered. | HIGH |
| C24 | 16-10 | MEDIUM | StrictMode's double effect can strand the panel on Getting your copy. | refuted | `P16/16-10-PLAN.md:108` already requires the guard. React repeats effects under StrictMode only in a development build, so "in production" is wrong. | n/a |
| C25 | 16-10 | MEDIUM | Two contexts in the walk are opened outside `openControlled`, and `DEV_DATA_VERSION` arrives as a string. | partial | `15-offline-walk.mjs:360,493,505` exist as cited. The plan says "join each fresh context" (`P16/16-10-PLAN.md:134`) and its own check runs both walks to WALK PASS. The string point is true and unsaid in the plan. | LOW |
| C26 | 16-11 | HIGH | The status item is rendered with no below-724 guard, and the CSS hides only `.shell__place` there, so it shows on a phone-width bar. | confirmed | `app/src/styles/shell.css:1301-1303`; `app/src/ui/Shell.jsx:293` (Update is gated in JS); `P16/16-11-PLAN.md:98` has no guard; D-09 says from 724 up (`P16/16-CONTEXT.md:68`). No test looks at 723 for the status item. Only the dev entry can make a device behind in Phase 16. | MEDIUM |
| C27 | 16-11 | MEDIUM | The three Shell test files mock a repository with no `waitingCount`. | partial | `app/src/ui/Shell.test.jsx:15`, `Shell.flyout.test.jsx:17`, `Shell.update.test.jsx:14-19` are as cited. It bites only if the provider is mounted inside Shell and calls it unguarded; Task 2's own check runs all of `src/ui` (`P16/16-11-PLAN.md:133`). | LOW |
| C28 | 16-12 | HIGH | The plan tells the executor to add rules to shell.css, which the stylesheet's ratchets forbid and the board does not need. | partial | `app/src/styles/shell.test.js:95-100,120-131,161-162`; `app/src/ui/tabindex-scan.test.js:283-288`; the board's rules are all `sc-` (`.planning/canvas-generators/p16c.py:52-65`). But the instruction is "add only what the board's CSS adds" (`P16/16-12-PLAN.md:90`), which is nothing, and the plan's check runs both ratchets (`:93`). Pointing at the 1099.98 block (`:86`) is misleading. | LOW |
| C29 | 16-12 | MEDIUM | The fly-out's Tab trap could meet stale list items. | refuted | `P16/16-12-PLAN.md:90` closes the list when the fly-out opens. No key press can land between that state change and its render; the reviewer gives no failing case. | n/a |
| C30 | 16-13 | MEDIUM | `startServer` wipes its site, so a restart would lose the first maker's rows; the D1 read must name the scratch site. | partial | `15-offline-walk.mjs:137-138` is as cited. The plan never restarts in that mode (`P16/16-13-PLAN.md`, Task 2). It does leave unsaid where `wrangler d1 execute --local` runs. | LOW |
| C31 | 16-14 | MEDIUM | `d1 list` proves read access only, and Task 3 has no step for a failed create. | partial | The plan says so itself in A2 ("a failed create also routes to the token row"), but Task 3's action carries no such step. | LOW |
| C32 | 16-15 | MEDIUM | 16-check.sh leaves out five checks 15-check.sh ran, on files Phase 16 changes. | confirmed | `.planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh:89-105` runs `--pens`, 15-offer-conform, 15-policy-conform, 13-board-sheet and 15-board-library; `P16/16-15-PLAN.md` Task 1 lists none. `15-policy-conform.mjs:561-565` opens its own fresh context on a static server, so after 16-10 it meets the panel, and no plan joins it or runs it (`P16/16-16-PLAN.md:104` says it is not re-run). | MEDIUM |
| C33 | 16-15 | MEDIUM | Task 3 names a row that answers A1, and no row measures A1. | confirmed | `P16/16-15-PLAN.md`, Task 1's seven rows and Task 3's "Open at UAT"; `P16/16-08-PLAN.md:101` sends A1 to plan 16-14, which does not measure it. Research says the design does not depend on A1 (`P16/16-RESEARCH.md:614`). | LOW |
| C34 | 16-15 | MEDIUM | The `check-api-inside` Expect line could pass on a 403 "signin" answer. | partial | The row already says "a short JSON line naming dataversion, not the login page", which tells the two apart. Quoting the exact body would be clearer. | LOW |
| C35 | 16-16 | HIGH | A second-phrase span placed directly inside the inline-flex link becomes its own flex item: a 6px gap before the dot and a wider box than the board. | confirmed | Measured on `app/dist` at 1366, built CSS (`app/src/ui/library/BarStatusItem.css:12-16`): the plan's markup (`P16/16-16-PLAN.md:124`) is 2.22 px wider than the board's single text node in WebKit and 2.13 px in Chrome, with 6.0 px before " · "; wrapped in one outer span the difference is 0.00. The conformance tolerance is 0.5 (`15-offer-conform.mjs:42`). 16-16's jsdom tests pass; it surfaces in wave 6 in a file outside 16-11's list. | MEDIUM |
| C36 | 16-16 | HIGH | The board check fails `.sc-read` width by 16 px (736 against 720), and ComponentsPieces' Still has no board prop. | partial | `app/src/ui/ComponentsPieces.jsx:23-27` has no board prop, so the plan's "how ... stills carry a board prop" (`P16/16-16-PLAN.md:89`) is wrong. The 736 is wrong: measured, `.sc-read` in a block stage is 1366 wide and 513 in the flex stage, against the board's 720. The spec the plan writes can skip that width, as `13-board-pieces.mjs:54-61,105-112` does, and the plan's own board check shows it. | LOW |

#### Wrong citations

1. 16-16: "`div.sc-read` in `.cp-stage` measures 736px (640 + 96)". Measured 1366 px in a block stage and 513 px in the flex stage, in WebKit; the figure is wrong, though the board's 720 px wrapper is real.
2. 16-05: the review says cf.mjs checks "only for INSERT, UPDATE, DELETE, DROP, CREATE, ALTER, REPLACE". `P16/16-05-PLAN.md:38` and `:165` allow one SELECT or PRAGMA and refuse everything else.
3. 16-01: `product-requirements/01-product-brief.md:77` is cited as saying "Accepted D16 leaves storage and synchronization architecture open". It says "Storage and synchronization architecture remain open decisions." and does not name D16. Lines 5 and 19 of the other two files carry the quoted sentence.
4. 16-09: `16-RESEARCH.md:495` is cited for "Sheet code and catalog rules included". The sentence is at line 498.

Also wrong, though not a citation: 16-10 says StrictMode strands the panel "in production". React's double effect is development-only.

#### What I did not check

- The 15 LOW concerns.
- Anything that needs Phase 16 code: none exists yet. C13 and C14 were not run, because `@cloudflare/vitest-plugin` and `jose` are not installed.
- jose's handling of an undefined audience (C15) is from my knowledge of the library, not read from source here.
- The two measurements (C20, C35, and the width in C36) used `app/dist` as built on 2026-12-06, Playwright WebKit and Chrome at 1366 by 1024. No device was involved; both are device-unverified.
- `library-source.test.js:306-312` and `p16.py:289` were read only far enough to see that they exist.


### Verdict on the ergo review of the Phase 16 plans

Checked by Bishop, 2026-12-13. Read-only: nothing in the repo was changed, no test or browser was run (no Phase 16 code exists yet).
Paths are relative to `/Users/mark/Documents/projects/sprinkles`. `P/` stands for `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.

#### Counts

- HIGH or MEDIUM concerns in the review: 27 raw, 25 after merging two pairs that are one point each (the `/api/state` 0/0 expectation, raised under 16-07 and again under 16-08; the status item below 724, raised under 16-11 and again under 16-12).
- Confirmed 12, partial 11, refuted 2.
- LOW concerns counted and not verified: 17.
- Confirmed and rated HIGH by me: 1 (E16). The reviewer rated 7 raw concerns HIGH (6 distinct): 1 stays HIGH, 3 are confirmed at MEDIUM (E5, E10, E20), 1 is partial at LOW (E14), 1 is refuted (E9).

#### Table

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| E1 | 16-01 | MEDIUM | The plan asks Mark to decide the data version's name and start and the central table names, which CONTEXT gives to Claude, and offers a `table-per-kind` option the phase cannot honour without a replan. | confirmed | `P/16-CONTEXT.md:87-91` lists both under Claude's Discretion; `P/16-01-PLAN.md:72` says they are "Mark's call, not the executor's", `:111` writes the two decide rows, `:162` and `P/16-06-PLAN.md:85,97` say `table-per-kind` stops the phase for a replan and make 16-06 (so every later wave) wait on the answers. | MEDIUM |
| E2 | 16-01 | MEDIUM | PROJECT.md line 123 keeps "D16 keeps storage open and governs" because the plan appends to it, and the POLICY-03 sweep would not catch it. | partial | `.planning/PROJECT.md:123` holds the sentence and `P/16-01-PLAN.md:164` says "append to the line 123 paragraph that D16 is now settled"; the sweep at `P/16-15-PLAN.md:88` checks only the Persistence label, the register and PRODUCT.md. The paragraph is a dated note on old-sprinkles and the appended sentence corrects its reading, so "contradiction" is overstated; `.planning/PROJECT.md:88` ("the open storage decision") is also left alone and no plan names it. | LOW |
| E3 | 16-03 | MEDIUM | The drafts rule keeps every pen or edit draft whose version id is in the copy and leaves D-04's fit test to the page, so a draft that does not fit stays in IndexedDB after the replace. | partial | `P/16-03-PLAN.md:145` says exactly that; D-04 at `P/16-CONTEXT.md:41-42` names both conditions. The consequence is overstated: this is what already happens after an import (`app/src/domain/draft.js:304-305`, "the page deletes it quietly"), and Home and the recipe page already name only drafts that pass the fit test (`app/src/ui/RecipeList.jsx:105-115`, `app/src/ui/RecipePage.jsx:379-392`), so nothing shows. It is a quiet narrowing of D-04's wording that the plan does not record as one. | LOW |
| E4 | 16-03 | MEDIUM | The upgrade test asks for the export before and after to be identical, but every export carries a fresh timestamp. | confirmed | `app/src/store/transfer.js:798` writes `exportedAt: new Date().toISOString()`; `P/16-03-PLAN.md:172` asks for "exportStore's file identical to the one exported before the upgrade". Taken literally the assertion fails, or passes only when both calls land in one millisecond. A one-line fix inside the plan's own new test. | LOW |
| E5 | 16-04 | HIGH | `BarList.jsx` needs raw buttons for its rows, the raw-control gate allows them only in listed files, and the plan neither lists the gate file nor adds BarList to the list, so "the scan passes" cannot hold. | confirmed | `app/src/ui/tabindex-scan.test.js:38-45` (`SHARED_CONTROL_FILES` holds only `ui/library/Button.jsx` and `ui/library/BarButton.jsx` from the library), `:191-194` (any `button` in another file is a violation, `tabIndex={0}` does not save it), `:495-516` (run over every non-test `.jsx`). `P/16-04-PLAN.md:96` has rows render "a button with literal tabIndex 0", `:107` requires the scan to pass, and `:7-14` (`files_modified`) leaves the gate file out. Certain red gate; the fix is one allowlist line, but it is an edit to an enforcement test outside the plan. | MEDIUM |
| E6 | 16-05 | MEDIUM | The fake deploy harness labels every wrangler call `deploy` or `versions`, fires its at-deploy hook on any `deploy`, and returns `// <spec>` for `git show`, which the new JSON config gate cannot parse. | confirmed | `app/scripts/deploy.test.mjs:43`, `:92-96`, `:119-122`. `P/16-05-PLAN.md:108` asks for the spawn order "tests, build, bundle, migrate, deploy" and `:143` makes a JSON parse failure a config gate failure in every mode, without saying the labels and the `git show` fixture must change first. The file is in the plan's `files_modified`, so this is missing detail, not a missing file. | LOW |
| E7 | 16-05 | MEDIUM | `wrangler d1 migrations apply` prompts unless non-interactive, the deploy spawns with inherited stdio, and the plan leaves it to the first real deploy; `-y, --force` exists. | partial | `app/scripts/deploy.mjs:49-52` (`stdio: 'inherit'`); wrangler 4.169.0's own help (run locally) lists `-y, --force` and says the confirmation "will be skipped" in a non-interactive command line. The plan already flags it as A10 (`P/16-05-PLAN.md:85`) and measures it at `P/16-15-PLAN.md:24`; Claude runs the deploy without a terminal, and a stalled migration uploads nothing. Adding `--force` would still remove the doubt. | LOW |
| E8 | 16-06 | MEDIUM | The shape pin fails on any change of `STORE_SCHEMA_VERSION` with a message saying a record shape changed and `DATA_VERSION` must rise, though that number is the export file's own. | confirmed | `app/src/store/transfer.js:52-63` calls it "the store file's own bookkeeping number", and its bump to 8 was for a `library` array, not a synced record's shape; `P/16-06-PLAN.md:148` fixes the message; `P/16-01-PLAN.md:111` itself says the file's number "also rises for changes that are not a record shape". Wording of one test message. | LOW |
| E9 | 16-07 | HIGH | A prefix match on `/api` would send `/apis` to the API and break the existing test. | refuted | `P/16-07-PLAN.md:104` already says "send every path starting /api/ (and /api itself) to handleApi", which is the routing the reviewer asks for. The `/apis` test exists (`app/worker/index.test.js:104-106`) and the plan's Task 3 verify runs the whole suite (`P/16-07-PLAN.md:163`). Only the acceptance grep at `:114` is loose (`startsWith('/api` matches both forms). | n/a |
| E10 | 16-07, 16-08 | HIGH (raised twice) | 16-07's test expects `seq 0, total 0` from the first `/api/state`; 16-08 seeds before every route, so the same request then answers 39 and 39, and 16-08 does not list that test file. | confirmed | `P/16-07-PLAN.md:106` ("dataVersion 1, seq 0, total 0"); `P/16-08-PLAN.md:115` ("call ensureSeeded right after the maker is found or created, before any route, on every verified request") and `:35`; `P/16-08-PLAN.md:7-17` (`files_modified`) has no `app/worker/api.workers.test.js`. A certain red test in wave 4, caught by 16-08's whole-suite verify (`:173`), fixed by two numbers in a file outside the plan. | MEDIUM |
| E11 | 16-07 | MEDIUM | An unknown but verified GET that ends in 404 still seeds the maker, as a side effect and not a stated decision. | refuted | It is stated: `P/16-08-PLAN.md:35` ("on the first request, whatever the route"), `:64` ("before the routes on every verified request"), and D-01 at `P/16-CONTEXT.md:24` ("On a maker's first verified request"). | n/a |
| E12 | 16-08 | MEDIUM | The ledger holds only id, table and revision, so it cannot see one id reused in the same table for a different record. | partial | `P/16-08-PLAN.md:143,148` (`{ id, tbl, addedIn }`). True, but D-02 itself allows a later build to change a seed record's text under the same id (`P/16-CONTEXT.md:25`), so a body hash would flag permitted edits as well; "another meaning" is not mechanically separable from "changed text". | LOW |
| E13 | 16-09 | MEDIUM | `validateStoreFile` checks shape only; the parent and recipe resolution gates live in `importStore`, so the first copy is validated less than an import. | confirmed | `app/src/store/transfer.js:686-735` (no cross-record check) against `:820-826` and `:836-850` (parent and recipe gates inside `importStore`); `P/16-09-PLAN.md:28,107` call `validateStoreFile` alone, and `P/16-RESEARCH.md:499` says "One validator set serves import and first copy". In Phase 16 the central copy is only the tested seed, so nothing bites yet; it matters once Phase 17 lets devices write. | LOW |
| E14 | 16-10 | HIGH | The dev config is told to take the production assets block, whose `./dist` would resolve under `app/worker-dev/`. | partial | `app/wrangler.jsonc:9` (`"directory": "./dist"`), `P/16-10-PLAN.md:134` ("the assets block as the production config's", while the same sentence writes `../worker/migrations` for the folder beside it), and `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:133-142` (the scratch site links `dist` beside the config so relative paths resolve). Copied literally the path is wrong, but the wording is loose rather than wrong, the file is the plan's own, and the first `wrangler dev` fails loudly inside the plan's verify (`:137`). Not a block on "every WebKit, LAN and conformance check". Not run. | LOW |
| E15 | 16-10 | MEDIUM | The existing Shell tests mount Shell with no new provider and a stub repository, so they throw or show the panel unless the new contexts have a default. | partial | `app/src/ui/Shell.test.jsx:15` (`repository: {}`) and `:26-39` (no provider). The plan does not name the default, but it already requires "The existing Shell tests pass unchanged" (`P/16-10-PLAN.md:118`) and runs them in Task 1's verify (`:111`), so the default is forced. Worth one sentence in the plan: a missing provider reads as joined. | LOW |
| E16 | 16-11 | HIGH | The waiting count is refreshed "when the store revision changes", but that number moves only after an Import, so a Save never raises the count in the bar. | confirmed | `app/src/ui/Shell.jsx:255` (state local to Shell) and `:576` (its only writer, after a successful import; `grep` finds no other `setStoreRevision`); `app/src/store/repository.js` has no change notification. `P/16-11-PLAN.md:98` names that trigger, while `:32`, `:122`, `:155` and the iPad row at `P/16-15-PLAN.md:92` ("save a change, Expect · 1 waiting") all require the count to rise on a Save. D-08's one visible behaviour has no working trigger, and supplying one is a new piece of state plumbing the plan does not surface. | HIGH |
| E17 | 16-11 | MEDIUM | The This device page calls `take()` directly, so a press that cannot write a kept draft shows no reason. | confirmed | `app/src/ui/Shell.jsx:469-472` (only `pressUpdate` announces `UPDATE_REFUSED_STATUS`); `P/16-11-PLAN.md:98` ("Update (take) only when offered"). Worse than claimed: `busy` and `refused` are local to each `useNewBuild()` call (`app/src/ui/useNewBuild.js:15-16`), so the page's press leaves the bar's Update at rest and Shell's `refused` false. Rare path (a failed draft write), but it drops the approved why-line. | MEDIUM |
| E18 | 16-11, 16-12 | MEDIUM (raised twice) | The status item is rendered whenever the device is behind, the phone rule hides only `.shell__place`, and the 723 test does not look for it, so it can show below 724. | confirmed | `app/src/styles/shell.css:1297-1303` hides `.shell__tools > .shell__place` only and keeps the tools row; the item's class is `sc-ring sc-status` (`app/src/ui/library/BarStatusItem.jsx:35`); `P/16-11-PLAN.md:98` has no width condition and `P/16-12-PLAN.md:112` tests only Tools and the three tools at 723, against `P/16-12-PLAN.md:24` and `.planning/sketches/021-sync-in-the-bar/README.md:96,106` ("Below 724 the bar has no tools"). Not reachable on sprinkl.es in this phase (no device is behind; phone work deferred). | MEDIUM |
| E19 | 16-12 | MEDIUM | Close on the Import error panel focuses `importRef`, which is not rendered when Import lives in the Tools list. | partial | `app/src/ui/Shell.jsx:388-392`. The fact holds, but the plan already requires the outcome as a must-have and a named test (`P/16-12-PLAN.md:28`, `:115`) and has Task 1 read `closeImportErrors` (`:85`); only the ref change is left unsaid. | LOW |
| E20 | 16-13 | HIGH | `--old-profile` swaps the server and reloads, but the old build's service worker keeps serving the old app until Update is pressed, so the new build is never reached. | confirmed | `app/sw/sw.js:7-9,25-34` (no skipWaiting, no claim, the page comes from the precache; takeover only on the SKIP_WAITING message); the existing update walk has to nudge, wait for Update, press and wait for the reload (`.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:369-386`); `P/16-13-PLAN.md:106` says only "reload". The step cannot reach its own assertions as written. The reviewer's "silently test the old build" is overstated: the database 11 and Getting your copy assertions would fail loudly. | MEDIUM |
| E21 | 16-13 | MEDIUM | The old profile's kept draft should be asserted present after the update flush, before the first-copy rule is credited with keeping it. | partial | `app/src/ui/useNewBuild.js:21` (Update flushes kept drafts first). True once E20 is fixed, but the plan's end assertion ("the kept plan draft reopens on its version", `P/16-13-PLAN.md:106`) already covers survival through both steps; the extra assertion only helps tell which step lost it. | LOW |
| E22 | 16-14 | MEDIUM | The AUD tag and a possible D1 token permission are hard stops on Mark, and a `d1 list` that works does not prove `d1 create` will. | partial | The plan says so itself (`P/16-14-PLAN.md:74`, "a failed create also routes to the token row") and the reviewer writes that the plan "handles them correctly". What is missing is only an explicit failed-create branch in Task 3 (`:130`). A schedule note, not a defect. | LOW |
| E23 | 16-15 | MEDIUM | Opening `/api/state` in a signed-in browser sends no data version header, so it shows a 400, not the documented success body. | partial | `P/16-07-PLAN.md:104` (missing header is 400 `dataversion`, after the sign-in check) and `P/16-15-PLAN.md:92` (the row expects "a short JSON line naming dataversion"). The 400 is what the row intends: it proves A3. Success inside the login is shown by the first copy on sprinkl.es (`check-first-copy-mac`, same line), and criterion 4 is about refusals (`.planning/ROADMAP.md:292`). The row's wording is easy to misread; that part is the reviewer's own LOW. | LOW |
| E24 | 16-17 | MEDIUM | Too old's Update calls `take()` directly, so a failed draft write is silent, and the plan does not say where the reason would show while the panel stands in the Outlet's place. | confirmed | `P/16-17-PLAN.md:113,120`; `app/src/ui/Shell.jsx:469-472`, `:715-720` (the shell's notice is drawn beside the Outlet). Same root as E17, on a second surface in a second plan; one shared press action fixes both. | MEDIUM |
| E25 | 16-17 | MEDIUM | The first-copy lines and "Update ready." share one live region and the plan does not say when each is cleared, which could break the Phase 15 walk's checks. | partial | `app/src/ui/Shell.jsx:589-591` (one region, its text derived from the offer alone); `P/16-17-PLAN.md:24,120` and `P/16-11-PLAN.md:31` each add lines "through the shell's polite region" with no rule for how they combine or clear. The named consequence is not shown: the walk reads the region after a reload on a joined device (`15-offline-walk.mjs:328,381-389`) and `app/src/ui/Shell.update.test.jsx:170` pins the text. The real gap is a behind device with a build waiting, where "Update needed." and "Update ready." are both due in the one region. | MEDIUM |

#### Wrong or imprecise citations (3)

1. `16-CONTEXT.md:31-34` is cited for D-04's two conditions (E3). Those lines are the data version heading and D-03. D-04 is at lines 41-45.
2. `16-01-PLAN.md:162` is cited for the append to PROJECT.md line 123 (E2). That text is on line 164; line 162 is the paragraph about recording Mark's answers.
3. `16-17-PLAN.md:121` is cited for the direct `take()` call (E24). Line 121 is the closing `</action>` tag; the text is on lines 113 and 120.

Every other citation I opened says what the review claims, to within a line or two (`Shell.jsx:465-471` for `pressUpdate` at 469-472; `Shell.jsx:590-592` for the region at 589-591; `transfer.js:820-827` is the comment describing the gates, the code is at 836 onward).

#### Not checked

- The 17 LOW concerns.
- Nothing was run: no Vitest, no Playwright, no `wrangler dev`. E14 and E20 rest on reading the config, the service worker and the existing walk, not on a run. E7 rests on wrangler's own help text, not on a remote migration.
- The boards (`getting-your-copy.html`, `update-needed.html`) were not read for a rule on spoken lines (E25) or on a refused Update (E17, E24).
- The reviewer's Strengths lines and its citations inside LOW concerns (for example `03-decision-register.md:53-55`, `ReadingLayout.jsx:14-22`).


### Verdict on the qwen review of the Phase 16 plans

Checked by Bishop on 2026-12-13 against the repo at HEAD 2558297c (app tree identical to 38c7c158; the review read 04a65e9a, two config-only commits earlier). Read-only: nothing in the repo was changed.

Paths are relative to `/Users/mark/Documents/projects/sprinkles`. `P/` stands for `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.

#### Counts

- HIGH or MEDIUM concerns in the review: 18 bullets, 16 distinct points (the waiting-count refresh appears under 16-03 and 16-11; the 10 second service worker wait appears under 16-09 and 16-17).
- Confirmed 7, partial 9, refuted 0. All 16 were checked.
- Confirmed findings I rate HIGH: none. Four confirmed at MEDIUM (Q2, Q4, Q13, Q15), three at LOW (Q9, Q10, Q14).
- LOW concerns counted and not checked: 35.
- Wrong citations: 3, plus one trivial miscount (listed under the table).

#### HIGH and MEDIUM concerns

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| Q1 | 16-01 | MEDIUM | The `file-number` option on the data version row contradicts STORE-04 and D-03, so offering it risks an answer that breaks the requirement. | partial | `app/src/store/transfer.js:58` the file number rose to 8 only because the file gained a `library` array, so tying the data version to it would break STORE-04's "changes only when the shape of a record changes" (`.planning/REQUIREMENTS.md:34`); but `P/16-CONTEXT.md:89` leaves the tie to `STORE_SCHEMA_VERSION` open as Claude's discretion (D-03 at `:32` separates it only from the database version and the build), the option's own text states the cost (`P/16-01-PLAN.md:111`), and `P/16-06-PLAN.md:85` handles that answer without a replan. | LOW |
| Q2 | 16-01 | MEDIUM | The `table-per-kind` option, if chosen, voids the later plans, and the row does not say so. | confirmed | `P/16-01-PLAN.md:111` and `:139` give that option only the cost "a migration for every shape change", while `P/16-01-PLAN.md:162` and `P/16-06-PLAN.md:85` say that answer stops the phase for a replan; 16-01 is wave 1 beside 16-03 and 16-05, so the stop would land after the database bump and the deploy gate have merged. | MEDIUM |
| Q3 | 16-03, 16-11 | MEDIUM (twice) | The waiting count has no refresh trigger: 16-11 says "refreshed when the store revision changes", a mechanism that does not exist, and 16-03 adds none. | partial | `app/src/ui/Shell.jsx:255` the store revision does exist, as Shell state passed through the Outlet (`:720`); its only writer is `:576`, after a successful import, so a save never moves it, and the plan's own test "after a version is saved through the repository, it reads Update needed, 1 waiting" (`P/16-11-PLAN.md:122`) cannot pass on the trigger named at `P/16-11-PLAN.md:98`. `app/src/store/repository.js` has no change listener (only `onBlocked`, `:116`). The reviewer's fact is wrong, the point stands and is sharper. | MEDIUM |
| Q4 | 16-05 | MEDIUM-HIGH | The config gate makes every deploy fail, placeholder mode included, from wave 1 until 16-14 in wave 9, with no stated path for a hotfix. | confirmed | `P/16-05-PLAN.md:143` the gate runs right after STAGE "in placeholder mode too" and a missing `d1_databases` is a problem (`:137`); `app/wrangler.jsonc` has no such key; 16-05 is wave 1 and 16-14 wave 9; `app/scripts/deploy.mjs:3` accepts no argument that skips a gate; no plan names a hotfix path (`P/16-05-PLAN.md:215` only says main is not deployable). Held below HIGH because the freeze is deliberate and stated, the hosted app keeps serving the pre-phase build, and `P/16-03-PLAN.md:216` already makes wave-1 main unsafe to deploy (database 11), so the reviewer's remedy (gate on the staged `/api` content) would not give a hotfix path back. | MEDIUM |
| Q5 | 16-05 | MEDIUM | The remote migration running unattended (A10) is unproven until the first real deploy; a prompt would hang it. | partial | `P/16-05-PLAN.md:85` flags exactly this and `P/16-15-PLAN.md:24` and `:135` record it on the first deploy; `app/scripts/deploy.mjs:49` `realSpawn` has no timeout, so the hang is possible, but nothing is uploaded before MIGRATE passes. A restated flagged assumption. | LOW |
| Q6 | 16-06 | MEDIUM | The first workerd test leaves how GET / is answered from ASSETS unspecified. | partial | `P/16-06-PLAN.md:99` says only "a fake ASSETS binding if the plugin needs one"; `P/16-RESEARCH.md:123` verified the plugin loads with no `dist`. The gap is real and costs executor time only. I could not test the consequence: `@cloudflare/vitest-plugin` is not in `app/node_modules` yet. | LOW |
| Q7 | 16-06 | MEDIUM | The move to two Vitest projects does not name other config consumers (coverage, `scripts/*.test.mjs`, the deploy's test gate now needing workerd). | partial | `app/vitest.config.js:6` is ten lines with no coverage settings; `P/16-06-PLAN.md:99` and `:103` hold the app project's passed count equal before and after, which covers the scripts tests; `P/16-06-PLAN.md:29` and `P/16-RESEARCH.md:151` state that `npm test`, the deploy's gate, runs both projects. What remains true: a workerd failure blocks every deploy, which is intended. | LOW |
| Q8 | 16-07 | MEDIUM | Whether Access sends `Cf-Access-Jwt-Assertion` to this Worker (A3) is unproven until production; if absent every device stops at "Couldn't finish". | partial | `P/16-07-PLAN.md:90` and `P/16-RESEARCH.md:616` flag it, and `P/16-15-PLAN.md:92` (`check-api-inside`) reads it after the deploy; it fails closed and `check-export-before-copy` (`P/16-14-PLAN.md:90`) comes first. A restated flagged assumption with no missing step the reviewer could name. | LOW |
| Q9 | 16-09, 16-17 | MEDIUM (twice) | With service workers blocked in Playwright, `navigator.serviceWorker.ready` never resolves, so every such context waits the full 10 seconds before Ready. | confirmed | Measured on `app/dist` served at 127.0.0.1: WebKit and Chrome with `serviceWorkers: 'block'` both gave `ready` still pending after 6 s, no registration, secure context true (allowed contexts resolved at once). `P/16-09-PLAN.md:90` sets the wait at 10 s and `P/16-10-PLAN.md:108` passes `navigator.serviceWorker?.ready`. The cost is small: `.planning/phases/13-the-component-library/13-board-check.mjs:377` opens two contexts, so about 20 s per board-check run, plus one Ready per engine in `16-copy-conform.mjs`. | LOW |
| Q10 | 16-10 | MEDIUM | What `useFirstCopy` returns with no provider is never stated, and existing Shell tests mount Shell without one. | confirmed | `app/src/ui/Shell.test.jsx:26` renders `<Shell />` inside `CatalogFixture` and a router only; `P/16-10-PLAN.md:108` names no default while `:118` requires "the existing Shell tests pass unchanged", which forces an unwritten, untested default of joined (a fail-open default for the gate). The task's own verify catches a wrong choice on the first run, so the cost is one loop. | LOW |
| Q11 | 16-10 | MEDIUM | `startServer` removes the scratch site on every call, so the local D1 is wiped on each restart, and the plan does not say so. | partial | `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:138` `rmSync(site, ...)` is as cited; but every restart in the plans is join then behind (`P/16-11-PLAN.md:155`, `P/16-15-PLAN.md:72`), where the 426 comes before any maker lookup (`P/16-07-PLAN.md:29`), so nothing in Phase 16 depends on the server remembering the maker. The reviewer concedes this. | LOW |
| Q12 | 16-12 | MEDIUM | Pixel-exact conformance over eight widths, two engines and two states is brittle and will cost executor time. | partial | `P/16-12-PLAN.md:143` the matrix is as described, but it is held "on 16-behind-conform.mjs's model", which is `15-offer-conform.mjs` with `BOX_TOLERANCE = 0.5` (`.planning/phases/15-sprinkles-opens-with-no-connection/15-offer-conform.mjs:42`), not pixel-exact; side-by-side in both engines is the project's rule, and the reviewer names no defect. | LOW |
| Q13 | 16-13 | MEDIUM | In `--old-profile` the old build's service worker keeps serving the old build after the server is swapped; a plain reload does not reach the new build, and the plan never names pressing Update. | confirmed | `app/sw/sw.js:7` no skipWaiting at install, `:25` precache, `:27` navigations to app routes answered from the precached page; the mode serves the old build on 127.0.0.1 (a secure context, so the worker registers) and `P/16-13-PLAN.md:106` then says only "serve the new build at the same origin and port through the dev entry; reload; assert database version 11". The read_first at `P/16-13-PLAN.md:102` points at the `--update` mode but the action does not say to take the offer. An executor who blocks or unregisters the worker instead would pass the walk without exercising Update, flush, reload, upgrade, first copy, which is the path each of Mark's devices takes at the first deploy. | MEDIUM |
| Q14 | 16-14 | MEDIUM | A wrong AUD tag is caught only after the deploy; the row has no cross-check that the application is the one for sprinkl.es. | confirmed | `P/16-14-PLAN.md:90` the row's steps are "open the Sprinkles application; on Overview, copy the AUD tag, Expect: 64 letters and numbers", and `:134` checks format only. It fails closed (403 for all), the Mac row finds it at once, and the fix is one config edit and a deploy. | LOW |
| Q15 | 16-15 | MEDIUM | `check-api-inside` opens `/api/state` in the address bar, which sends no data version header and so gets the 400 `dataversion` answer, not the 200; the Expect line matches both, and no inside request is scripted. | confirmed | `P/16-07-PLAN.md:29` and `:104` a verified request with no `X-Sprinkles-Data-Version` gets 400 `error dataversion`; `P/16-15-PLAN.md:92` the row says "Expect: a short JSON line naming dataversion, not the login page", so Mark will see a line that begins with "error" and the row does not say that is the pass; `P/16-15-PLAN.md:163` (T-16-31) claims the row "proves the signed-in path". `.planning/ROADMAP.md` Phase 16 success criterion 4 says "shown by scripted requests from outside and inside the login"; no plan scripts an inside request. The row does still prove A3 (the 400 is only reachable past the 403). | MEDIUM |
| Q16 | 16-15 | MEDIUM | PHASE16 PASS waits on Sid's Impeccable edit of `PRODUCT.md`, which no plan owns. | partial | `PRODUCT.md:13` and `:119` still call D16 open, as cited; but executors may not write `PRODUCT.md`, so the plans do the permitted thing: `P/16-01-PLAN.md:208` names both lines for the orchestrator and `P/16-15-PLAN.md:86` makes it a stop-and-report precondition with no exception. What is missing is only a tracked item between wave 1 and wave 10. (`P/16-01-PLAN.md:38` names line 119 alone, a small inconsistency inside the plan.) | LOW |

#### Wrong citations

1. **Q3 (16-03, 16-11): "names a mechanism that does not exist".** The store revision exists: `app/src/ui/Shell.jsx:255` (`storeRevision`), handed to routed pages at `:720`, written only at `:576` after an import. The reviewer searched `repository.js` alone. The concern survives because that one writer never runs on a save.
2. **Q1 (16-01): "D-03 in CONTEXT already locks its own number" against the export file's number.** `P/16-CONTEXT.md:32` separates the data version from the database version and the build; `P/16-CONTEXT.md:89` expressly leaves "whether the export file's STORE_SCHEMA_VERSION is tied to the data version" to Claude's discretion. The STORE-04 half of the claim is right.
3. **Q7 (16-06): "coverage settings" as a config consumer the plan fails to name.** `app/vitest.config.js` has no coverage settings, and `app/package.json:10` has one test script.
4. **Trivial miscount (Q4 and the cross-plan summary): "nine waves" and "nine-wave deploy freeze".** The gate lands in wave 1 and 16-14 is wave 9, so the frozen waves are 1 to 8.

Every line number I checked in the HIGH and MEDIUM concerns was exact: `transfer.js:63`, `13-board-check.mjs:332`, `sw.js:25`, `useNewBuild.js:21`, `15-offline-walk.mjs:136` and `:138`, `PRODUCT.md:13` and `:119`, and the quoted research line (`P/16-RESEARCH.md:415`).

#### What I did not check

- The 35 LOW concerns, and the review's Strengths sections.
- Q6's consequence (whether GET / needs a real `dist` or an ASSETS stub under the plugin): the plugin is not installed yet.
- Anything on sprinkl.es, in the Cloudflare dashboard or on Mark's iPad. Q5, Q8 and Q14 concern production behaviour that only the first deploy and Mark's rows can show; they are device-unverified and production-unverified.
- Q9 was measured in Playwright WebKit and system Chrome on the Mac against the existing `app/dist`, not on a device. The probe script lived in the scratchpad and was removed.


### Verdict on the glm review of the Phase 16 plans

Checked by Bishop on 2026-12-13 against main at 2558297c (app/ unchanged since 38c7c158). Read-only; nothing was run in a browser, because no Phase 16 code exists yet.

Paths: plans are `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-NN-PLAN.md`, written below as `16-NN:line`. CONTEXT is `16-CONTEXT.md` and RESEARCH is `16-RESEARCH.md` in the same folder.

**Counts:** 18 distinct HIGH or MEDIUM concerns (the review states them 27 times; findings A, B, C and D are repeated under each plan they touch). 6 confirmed, 10 partial, 2 refuted. 26 LOW mentions (24 distinct) counted and not checked. All 18 were checked.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| G1 | 16-07, 16-10, 16-11, 16-12, 16-15 | HIGH | With the dev entry at `DEV_DATA_VERSION 2` the Worker answers 503, not 426, so "Update needed" can never be shown. | refuted | `16-07:29` and `16-07:104`: the pipeline compares the request header with `options.dataVersion` (426) before it reads `central_meta` (503). A joined device sends 1 to a Worker at 2 and gets 426; the 503 check is never reached. `16-15:72` says the same, and `16-07:160` tests 426 before 405. | n/a |
| G2 | 16-10, 16-17 | HIGH | The panel's policy link goes to `/privacy`, which shows the same panel. | confirmed | `.planning/sketches/021-sync-in-the-bar/getting-your-copy.html:1303` holds `href="/privacy"` twice (Working and Stopped); `16-10:29` puts the panel at every address; `16-17:114` tests the panel "at /, /notebook and /privacy alike". No plan exempts the route or tests the link's target. | MEDIUM |
| G3 | 16-09, 16-10, 16-17 | HIGH | Nothing plans what `npm run dev`, `vite preview` and the old preview origin do once the panel gates every route. | confirmed | `16-RESEARCH.md:521-523` (Pitfall 4) asks for a bypass under `import.meta.env.DEV`; no plan names `import.meta.env`, `run dev` or `preview` (grep of all 17). `app/vite.config.js` has no proxy, so `/api/*` has no Worker there and `16-09:27` ends the copy as a failure. `.planning/ROADMAP.md:108` promises the copies at the preview address keep Export; a v2.1 build served there shows the panel instead. `16-13:138` allows one new Conventions bullet only, so the device-UAT rule in `.claude/CLAUDE.md` (build, then `preview --host`) stays as written and wrong. | HIGH |
| G4 | 16-05, 16-06 | MEDIUM | Main cannot deploy from 16-05 until 16-14, and no plan gives a way to ship a fix meanwhile. | confirmed | `16-05:31`, `16-05:143` (the gate applies in placeholder mode too), `16-05:215`, `16-06:192`; 16-14 is wave 9 (`.planning/ROADMAP.md:328`). `app/scripts/deploy.mjs:145` refuses any branch but main, so there is no side path. The freeze starts in wave 1, not wave 2 as the review says. | MEDIUM |
| G5 | 16-01 | HIGH | The checkpoint offers `file-number`, which reopens locked D-03. | partial | `16-CONTEXT.md:32` locks "its own number ... rises only when a record's shape changes"; `16-01:111` offers a number that "also rises for changes that are not a record shape". But `16-CONTEXT.md:89` leaves the tie to `STORE_SCHEMA_VERSION` open (to Claude), and `own-number` is the marked recommendation. The harm is G7, not the asking. | LOW |
| G6 | 16-01 | HIGH | The schema question was delegated to Claude and should not go to Mark. | partial | `16-CONTEXT.md:91` delegates "table and key names"; `16-01:27` and `16-01:72` make them Mark's answers. The row as written (`16-01:111`) asks three tables against a table per kind, a structure choice rated one-way (`16-06:124`), which is more than names. It adds no wait: the same checkpoint already blocks on the D16 look row. | LOW |
| G7 | 16-01 | HIGH | Two of the offered answers have no replanning path. | partial | True for `file-number`: only `16-06:85` branches (DATA_VERSION 9), while `16-06:32`, `16-06:159`, `16-07:106`, `16-07:160`, `16-15:27` and `16-15:135` hard-code 1. False for `table-per-kind`: `16-01:162` and `16-06:85` both say stop and replan the phase. | MEDIUM |
| G8 | 16-01 | MEDIUM | The register reads "Settled" before Mark approves. | partial | `16-01:109` writes the `D16 — Settled` table row, heading and three prose lines in Task 1. D-06 orders exactly this (`16-CONTEXT.md:60-61`: write the entry first, then the look row), and the section's Status reads "Proposed for Mark's approval" until Task 3. | LOW |
| G9 | 16-02, 16-06 | MEDIUM | No plan says how an executor's worktree gets `node_modules`, and the new config imports the plugin at load. | partial | True that no plan says how. But `16-06:97` already has the precondition, `app/vitest.config.js` already imports `vitest/config` at load, and Phase 15 executors linked the main checkout's folder each time (`.planning/phases/15-sprinkles-opens-with-no-connection/15-05-SUMMARY.md:123-126`), which holds the plugin after 16-02 Task 3. | LOW |
| G10 | 16-07, 16-09 | MEDIUM | A wrong AUD tag or a missing Access header gives every device a silent 403 that the panel reports as a connection problem. | confirmed | `16-07:31` (the Worker logs nothing), `16-07:104` (any verify error is null, then 403); `16-09:27` ("anything else, is a failure"); the first check that tells 403 from success is Mark's `check-api-inside` row after the deploy (`16-15:92`). The deploy's config gate checks the tag's shape only (`16-05:31`). | MEDIUM |
| G11 | 16-08 | MEDIUM | `ensureSeeded` runs on every verified request, one more query each. | partial | `16-08:64` confirms it runs every request; `16-08:37` makes it a read with no write. `16-RESEARCH.md:376` reads the maker row (which holds `seed_rev`) in the pipeline's first batch, so it need not be an extra query. The review itself calls it fine; `16-08:101` flags A1 and `16-15:71` reads the counts at UAT. | LOW |
| G12 | 16-10 | MEDIUM | The LAN rows run on plain http with no service worker, and the plans need to say so. | refuted | They say so: `16-15:72` ("plain http: no service worker, so Ready leaves out the offline sentence there, D-10"), `16-15:92` and `16-15:94`; `16-17:23` tests it. | n/a |
| G13 | 16-12 | MEDIUM | The hidden second phrase is checked for its accessible name but by no screen reader. | confirmed | `16-12:26` and `16-16:118` check the name in jsdom only; no plan has a VoiceOver step (grep); `.planning/sketches/021-sync-in-the-bar/README.md:95` and `:125` say no screen reader was run. The clip pattern is the app's existing one (`app/src/styles/app.css:42`). Device-unverified, small. | LOW |
| G14 | 16-13 | MEDIUM | `--old-profile` says "reload", but the old build's service worker keeps serving the old build until Update is pressed. | confirmed | `16-13:106` ("serve the new build at the same origin and port through the dev entry; reload; assert database version 11"). `app/sw/sw.js:7-9` and `:33-34`: no skipWaiting but on the SKIP_WAITING message; 38c7c158 holds that worker. `app/src/ui/useNewBuild.js:3`: the Update press writes kept drafts first, which is also the path Mark's real devices will take. | MEDIUM |
| G15 | 16-14 | MEDIUM | The export-first row does not name the iPhone, whose copy is also replaced. | partial | `16-14:90` says "on each device that holds recipes", which covers it without naming it. The iPhone did sign in at the hosted address (`.planning/phases/14-the-hosted-address-behind-the-login/14-device-checks.md:104-113`); "installed" is not recorded. The panel below 724 is unchecked by Mark's own deferral (`16-10:90`, `16-15:32`). | LOW |
| G16 | 16-15 | MEDIUM | The inside check is one address opened by hand, weaker than criterion 4's "scripted requests from outside and inside the login". | partial | `.planning/ROADMAP.md:292` and `16-CONTEXT.md:80` say scripted; `16-15:92` is Mark opening `/api/state`, which proves a signed-in request passes the check and nothing about an old header. But `16-RESEARCH.md:635` option (a) allows "or his device check", so "not planned" is wrong. | MEDIUM |
| G17 | 16-15 | MEDIUM | The PRODUCT.md precondition waits on Sid's Impeccable step and is tracked only in 16-01's summary. | partial | Also held by a hard stop: `16-15:73` and `16-15:86` ("stop and report so the orchestrator routes it; PHASE16 PASS has no exception"). `16-01:208` names it for the orchestrator. No list row is planned, which is the true part. | LOW |
| G18 | 16-17 | MEDIUM | A device that is too old and not yet joined is stuck: no button, no reading, no Export. | partial | `16-17:113` ("the not-here-yet line and no button"). It is the approved board's own state (`getting-your-copy.html:1303`, row "Too old, update not here yet", action "—"; `16-CONTEXT.md:76`), and it cannot occur while DATA_VERSION stays 1 (`16-11:82`). Worth a line in the update-pattern note, no more. | LOW |

#### Wrong citations and misreadings (8)

Line-level, all minor:

1. "`import.meta.env.DEV` only in the research and patterns files": `16-PATTERNS.md` holds no `import.meta.env`; only `16-RESEARCH.md:427` and `:523` do.
2. `PROJECT.md:123` listed among the lines where "provisional" appears: line 123 is the paragraph saying D16 keeps storage open and has no such word; "provisional" is at 86, 125, 131, 145 and 146.
3. `deploy-checks.mjs` "lines 237-259" for `childEnv`, `stageDigest` and `holdsSecret`: `stageDigest` is at line 226.

Plan text that does not say what the review claims:

4. Finding A reads 16-07 as answering 503 first; `16-07:29` and `:104` put 426 before 503. The review's own proposed test (header 1 against a Worker at 2 answers 426) already passes as planned.
5. Finding D says the freeze runs "waves 2 to 9"; 16-05 is wave 1 and `16-05:215` says "from this plan on".
6. 16-01: "`table-per-kind` ... no replanning path": `16-01:162` and `16-06:85` state stop and replan.
7. 16-10: the LAN service worker point "just needs to be stated": stated at `16-15:72`.
8. 16-15: "the research's option (a) ... is not planned": `16-RESEARCH.md:635` option (a) includes "or his device check".

Unsupported rather than wrong: "the hosted app is installed [on the iPhone] since Phase 14". Phase 14 records a Safari sign-in only.

About 45 other line citations were checked and are exact (the register lines, `db.js`, `draft.js`, `transfer.js`, `deploy.mjs:213-217`, `worker/index.js:21-28`, `15-offline-walk.mjs:136/146/319/965`, `hosting-repo.test.js:19/26-44/48-51/58`, `Shell.jsx:293/620/626`, `shell.css:220-222/784`, `tokens.css:51/415`, the sketch READMEs). The reviewer read the code. Its one headline error is a misread of pipeline order, not an invented file.

#### Not checked

- The 26 LOW mentions.
- A few Strengths claims with no line number (the 16-04 focusout note, `15-check.sh`'s step model).
- What `vite dev` really answers at `/api/copy`. I checked only that `app/vite.config.js` has no proxy.
- Anything in a browser or on a device.

#### Seen while checking, not the reviewer's finding (unverified)

- `16-15:90` serves the dev entry on the Mac's LAN address at "one fixed port the mode names" and does not name it. If that port is the one the old preview build used, the iPad's first copy there would replace the real copies ROADMAP.md:108 says nothing touches. The plan should name a port that is not the preview's.
- `16-15:92` `check-first-copy-mac` starts "sign in, Getting your copy". A Mac that has opened sprinkl.es before runs the Phase 15 service worker, so it meets Update first, as in G14. Walk the row before handing it over.


### Verdict on the neon review of the Phase 16 plans

Checked by Bishop on 2026-12-13, read-only. Review scored: `/private/tmp/claude-501/s/890711166224/scratchpad/review16/gsd-review-opencode-neon.md`.

Paths: `P/` is `/Users/mark/Documents/projects/sprinkles/.planning/phases/16-the-central-store-and-each-device-s-first-copy/`, `app/` is `/Users/mark/Documents/projects/sprinkles/app/`, `S21/` is `/Users/mark/Documents/projects/sprinkles/.planning/sketches/021-sync-in-the-bar/`, `P15/` is `/Users/mark/Documents/projects/sprinkles/.planning/phases/15-sprinkles-opens-with-no-connection/`.

#### Counts

- The review holds 46 HIGH or MEDIUM bullets. Six repeat another bullet, so 40 are scored: 20 confirmed, 18 partial, 2 refuted.
- 13 LOW concerns counted and not checked.
- Every HIGH and MEDIUM concern was checked. None is left unchecked.
- My severity for the 20 confirmed: 5 HIGH, 9 MEDIUM, 6 LOW.

Merged repeats: 16-06 "DATA_VERSION = 1" into N2; 16-11 "storeRevision" into N4; 16-12 "ref on BarList" into N8; 16-08 "api.workers.test.js" into N14; 16-17 "/privacy" into N23; 16-17 "live region" into N27.

#### Findings

| id | plan | reviewer | claim | verdict | evidence | my severity |
|----|------|----------|-------|---------|----------|-------------|
| N1 | 16-01 | MEDIUM | Task 3 rewords PROJECT.md line 86 but leaves line 88, which still calls the storage decision open. | confirmed | `/Users/mark/Documents/projects/sprinkles/.planning/PROJECT.md:88` reads "both depend on the open storage decision"; `P/16-01-PLAN.md:164` edits lines 86, 123, 131 and 146 only, and the sweep in `P/16-15-PLAN.md:88` does not look for it. | LOW |
| N2 | 16-01, 16-06 | MEDIUM | Later plans hardcode the data version 1 although the decide row offers `file-number` (9). | confirmed | `P/16-06-PLAN.md:85` says DATA_VERSION is 9 under file-number, yet `P/16-06-PLAN.md:148` pins `{ 1, 9, 6, 4 }`, `:159` greps `DATA_VERSION = 1`, `P/16-07-PLAN.md:106` and `P/16-15-PLAN.md:135` expect 1. Bites only if Mark picks the option that is not recommended. | LOW |
| N3 | 16-02 | HIGH | The real install in the main checkout drops `--ignore-scripts` and does not use the lockfile Task 2 proved. | confirmed | `P/16-02-PLAN.md:119` is `npm install --no-save jose@6.2.18 @cloudflare/vitest-plugin@1.10.0`; the scratch proof at `:100` uses `npm ci --ignore-scripts`, and T-16-04 at `:145` rests on it. The two named packages are checked for scripts; packages they pull in are not. | MEDIUM |
| N4 | 16-03, 16-11 | HIGH | The waiting count is to refresh "when the store revision changes", but the store revision moves only on Import. | confirmed | `app/src/ui/Shell.jsx:576` is the only `setStoreRevision` call under `app/src`; `P/16-11-PLAN.md:98` names that refresh and `:122` requires "1 waiting" after a repository save. No plan adds a write notice to `repository.js`, and it is not in 16-11's files. The four cited save sites are real (`CreationPage.jsx:780`, `useVersionPen.js:215` and `:257`, `useBatchRecording.js:451` and `:480`, `RecipePage.jsx:436`). | HIGH |
| N5 | 16-03 | MEDIUM | The drafts rule keeps an amend draft whose batch the copy removed, and an edit draft that no longer fits. | partial | `P/16-03-PLAN.md:145` leaves the fit test to the page on purpose, as D-04 words it (`P/16-CONTEXT.md:42`); `app/src/domain/draft.js:334-335` then refuses the orphan and the page deletes it quietly (`draft.js:305-306`). The edit-draft case needs a central batch the device lacks, which Phase 16 cannot produce. | LOW |
| N6 | 16-03 | MEDIUM | `waitingCount()` returns 39 on a device that has not joined. | partial | `P/16-03-PLAN.md:142` ("a record with no base counts 1") makes that true, but the only caller reads it once joined and shows it only while behind (`P/16-11-PLAN.md:98`). | LOW |
| N7 | 16-04 | HIGH | A raw `<button>` in `BarList.jsx` fails `tabindex-scan.test.js`, which the plan does not list. | confirmed | `app/src/ui/tabindex-scan.test.js:38-45` lists six files, `:191-194` fails any other, and the real-tree test at `:494-513` reads every `.jsx` including `ui/library/`. `P/16-04-PLAN.md:96` calls for a button with class `sc-ring sc-baritem`, `:107` requires the scan to pass, and `:8-14` omits the test file. | HIGH |
| N8 | 16-04, 16-12 | HIGH | `BarList` names no `ref`, so the Import error panel's Close cannot put focus on Tools. | partial | `P/16-04-PLAN.md:96` gives the signature with `...rest` and no `ref`; `app/src/ui/Shell.jsx:391` focuses `importRef`, which is not rendered from 724 to 1099; `P/16-12-PLAN.md:115` requires focus on Tools and `:8-12` omits `BarList.jsx`. React 19 passes `ref` inside `rest`, so it may work by accident; the plan does not say where `rest` lands. | MEDIUM |
| N9 | 16-04 | MEDIUM | Escape in the Bar list may also reach the recipe page's pen. | partial | `app/src/ui/RecipePage.jsx:301-312` is a document bubble listener that closes a clean pen on any Escape. `P/16-04-PLAN.md:117` names `InPlaceChoice.jsx` as the model, which stops the event (`InPlaceChoice.jsx:28`), but no behaviour line or test asks for it. A dirty pen is not closed. | LOW |
| N10 | 16-05 | MEDIUM | The `cf.mjs` allow-list admits any PRAGMA. | partial | `P/16-05-PLAN.md:165-166` allows "one SELECT or PRAGMA statement" and refuses seven write words; no later plan uses PRAGMA. The runner is used by Claude and Mark, and D1 accepts few PRAGMAs, so the reach is small. | LOW |
| N11 | 16-05 | MEDIUM | The dry-run `bundle/` folder stays in the stage and is hashed. | partial | `P/16-05-PLAN.md:104` says DIGEST and RECHECK "cover the staged files, dist and the bundle only": a stated choice. Both hashes see the same folder (`app/scripts/deploy.mjs:264` and `:345`), and no harm is shown. | LOW |
| N12 | 16-06 | HIGH | Task 1's verify runs the worker project before Task 2 adds the D1 binding. | confirmed | `P/16-06-PLAN.md:99` applies migrations to `env.DB` in Task 1; `app/wrangler.jsonc` has no `d1_databases` until Task 2 (`P/16-06-PLAN.md:122`). The plan foresees only the missing folder. By reading: the plugin is not installed, so not run. One executor fixes it inside the plan. | MEDIUM |
| N13 | 16-06 | MEDIUM | `index.workers.test.js` depends on `app/dist` existing. | partial | `P/16-06-PLAN.md:99` already allows "a fake ASSETS binding if the plugin needs one"; `P/16-RESEARCH.md:123` records that the plugin loads with no `dist`. `app/dist` is ignored (`app/.gitignore:11`), so a worktree has none. | LOW |
| N14 | 16-07, 16-08 | HIGH | 16-07's test expects `seq 0, total 0`; 16-08 seeds before every route and does not list that test. | confirmed | `P/16-07-PLAN.md:106` asserts seq 0 and total 0; `P/16-08-PLAN.md:115` calls `ensureSeeded` before any route, `:119` runs the whole worker project, and `:8-17` omits `api.workers.test.js`. | MEDIUM |
| N15 | 16-07 | MEDIUM | 426 is checked before 503, so a stale Worker answers "update" where it should answer "updating". | partial | `P/16-07-PLAN.md:104` has that order. A device at the Worker's own version passes 426 and gets 503, which is the case `P/16-RESEARCH.md:356` names. Only a device ahead of the Worker is misanswered, and briefly. | LOW |
| N16 | 16-07 | MEDIUM | `startsWith('/api')` would swallow `/apis`. | refuted | `P/16-07-PLAN.md:104` says "every path starting /api/ (and /api itself)"; the existing test at `app/worker/index.test.js:105-107` pins `/apis` to 200 and the plan's Task 3 verify runs it. | |
| N17 | 16-08 | HIGH | Without `addedIn` on the seed records, a rev 2 record gets seq 79, not "the next seq". | partial | `P/16-08-PLAN.md:115` drops `addedIn` (research has it at `P/16-RESEARCH.md:368-371`) and takes seq from the record's place; `:141` asks for "the next seq". Task 2 is test-first and may fix `seed.js` (`:148`); research calls gaps harmless (`P/16-RESEARCH.md:377`). No record is lost or overwritten. | LOW |
| N18 | 16-09 | MEDIUM | `validateStoreFile` alone skips the Sheet code, catalog and reference checks Import runs. | partial | `app/src/store/transfer.js:668-675` says those checks live in `importStore`, and `app/src/store/repository.js:407-414` repeats two of them; `P/16-09-PLAN.md:107` runs `validateStoreFile` only. In Phase 16 the central copy is the Worker's own seed and no route writes a sent record (`P/16-08-PLAN.md:46`). It matters from Phase 17. | LOW |
| N19 | 16-09 | MEDIUM | The paging loop never ends if the server keeps saying `next: true` without moving the cursor. | confirmed | `P/16-09-PLAN.md:107` pages "until next is false" with no guard and no test for it. Needs a faulty Worker. | LOW |
| N20 | 16-09 | MEDIUM | A body that will not parse, an id mismatch, an unknown table or a repeat is not given a clean end. | partial | `P/16-09-PLAN.md:107` and `:130` name no such case. Nothing is stored in any of them, since the apply comes after; only the reported end is unsaid. | LOW |
| N21 | 16-09 | MEDIUM | The 10 second wait for a service worker slows every run that blocks service workers. | confirmed | Measured in Playwright WebKit with `serviceWorkers: 'block'` on a static serve of `app/dist`: `navigator.serviceWorker` exists, the context is secure, and `ready` was still pending after 4000 ms. `P/16-09-PLAN.md:90` fixes the wait at 10 s; `/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-board-check.mjs:332` blocks workers in two contexts (`:377-378`). Time only. | LOW |
| N22 | 16-10 | HIGH | The Places button stays while the nav it opens is left out, so pressing it dims the page and Tab throws. | confirmed | `P/16-10-PLAN.md:108` keeps "the Places button where flyout is true" and leaves out "the nav rail". In `app/src/ui/Shell.jsx` that nav is the fly-out (`:684-685`); the press sets the scrim and `inert` on main (`:703-704`), and Tab runs `navRef.current.querySelectorAll` with no guard (`:363`). The fly-out shows up to 1589, so the iPad at 1366 has the button. Escape and a tap on the scrim still close it, so "inescapable" is overstated. What Places does here is not drawn. | HIGH |
| N23 | 16-10, 16-17 | HIGH | The panel's "Privacy and network policy" link leads to `/privacy`, where the plans show the panel again. | confirmed | `S21/getting-your-copy.html:1303` draws the link in Working and Stopped; `P/16-10-PLAN.md:29` shows the panel at every address and `P/16-17-PLAN.md:114` tests "/, /notebook and /privacy alike". The policy cannot be read until the copy ends, and not at all from Couldn't finish. | HIGH |
| N24 | 16-10 | MEDIUM | The shell reads drafts before the copy and keeps the answer after Start. | confirmed | `app/src/ui/Shell.jsx:323-334` re-reads only when the path or route state changes, and `:314-315` keeps the edit draft's name. Start to the same address changes neither. Needs an edit draft the copy removed; it clears on the next route change. | LOW |
| N25 | 16-10 | MEDIUM | `npm --prefix app run dev` stops at "Couldn't finish" and no plan says what replaces it. | confirmed | `P/16-RESEARCH.md:521-523` (Pitfall 4) warns of it and proposes a bypass under `import.meta.env.DEV`; no plan mentions the dev server, and `app/vite.config.js` has no proxy. Both CLAUDE.md files list the command. | MEDIUM |
| N26 | 16-10 | MEDIUM | The join must not reload the uncontrolled tab, and Task 2's verify leaves out `--pens`. | partial | `P/16-10-PLAN.md:137` runs the plain and `--update` walks only; `--pens` opens its own contexts (`P15/15-offline-walk.mjs:762`). The uncontrolled-tab part is a caution about code not yet written. The `--pens` gap is scored under N35. | LOW |
| N27 | 16-11, 16-17 | MEDIUM | One polite region must now say "Update ready.", "Update needed." and the first-copy lines, and no plan says how. | confirmed | `app/src/ui/Shell.jsx:590-592` is one region with one writer; `P/16-11-PLAN.md:31` and `P/16-17-PLAN.md:24` each add lines to "the polite region". Behind with a new build waiting is the drawn case, so two lines compete. The sub-claim that Too old lacks a spoken line is wrong: the board lists none (`S21/getting-your-copy.html:1303`, "Said aloud"). | MEDIUM |
| N28 | 16-11 | MEDIUM | The This device page's Update has no busy look and no notice when a draft cannot be written. | partial | `P/16-11-PLAN.md:98` passes `take` straight to the button; `busy` and `refused` are per caller (`app/src/ui/useNewBuild.js:15-16`), so the shell's handling at `Shell.jsx:468-471` is bypassed. No pen is mounted on that page, so a failed write is unlikely. | LOW |
| N29 | 16-12 | HIGH | The asked-for `shell.css` edit breaks `shell.test.js` and the `sc-` scan. | partial | The guards are as cited: `app/src/styles/shell.test.js:46` and `:120-131` (only `.place` rules under 1099.98), `:162` (six `@media`), `app/src/ui/tabindex-scan.test.js:281-287` (no `sc-` selector outside the library). The board adds nothing the app lacks (`app/src/styles/shell.css:185-189` already has the gap), so no edit is needed, and the task's own verify (`P/16-12-PLAN.md:93`) stops a wrong one. | LOW |
| N30 | 16-12 | MEDIUM | `useBelow1100` must copy the no-window guard. | refuted | `P/16-12-PLAN.md:90` says "on the pattern of useBelow724", and that pattern holds the guard (`app/src/ui/useBelowDesktop.js:41-43`). | |
| N31 | 16-13 | HIGH | In `--old-profile`, a reload over the old build's active service worker serves the old build. | confirmed | `P/16-13-PLAN.md:106` says "reload"; `app/sw/sw.js:7-9` has no skip at install and `:13` and `:25-29` answer a navigation from the precached page. The new build waits behind Update. The plan's read list names the `--update` mode that presses it, and the fix is inside the plan's own script. | MEDIUM |
| N32 | 16-14 | MEDIUM | The export row expects "a file named for today"; the file is `sprinkles-store.json`. | confirmed | `app/src/ui/Shell.jsx:430`; `P/16-14-PLAN.md:90`. It is the Expect line of a hard-gate row Mark walks on every device. | MEDIUM |
| N33 | 16-14 | MEDIUM | Task 3 has no step for a `d1 create` refused for lack of permission. | partial | `P/16-14-PLAN.md:74` already says "a failed create also routes to the token row"; the action at `:130` has no such branch. | LOW |
| N34 | 16-15 | HIGH | A1 is listed as open at UAT but no row or step measures it. | confirmed | `P/16-15-PLAN.md:92` writes rows for A3 and A5 only; `:135` asks for "the row that answers each"; `P/16-08-PLAN.md:101` says plan 16-14 measures A1 and it does not. `P/16-RESEARCH.md:614` says the design does not depend on A1. | LOW |
| N35 | 16-15 | MEDIUM | `16-check.sh` drops Phase 15 checks whose subjects Phase 16 changes. | confirmed | `P/16-15-PLAN.md:88` lists no `--pens`, `15-offer-conform`, `15-policy-conform`, `15-board-library` or `13-board-sheet`; `P15/15-check.sh:89-105` runs them. `P15/15-policy-conform.mjs:561` opens its own fresh context and is in no plan's files, so after 16-10 it meets the panel and nothing runs it. | MEDIUM |
| N36 | 16-15 | MEDIUM | The `check-api-inside` Expect line may confuse Mark. | partial | `P/16-15-PLAN.md:92` already says "a short JSON line naming dataversion, not the login page". The 400 is right by `P/16-07-PLAN.md:104`. A wording preference. | LOW |
| N37 | 16-15 | MEDIUM | The PRODUCT.md step has no owner until wave 10 stops on it. | partial | `P/16-15-PLAN.md:86` is a hard precondition that stops and reports; `P/16-01-PLAN.md:208` names the step for the orchestrator. Handled, but found late. | LOW |
| N38 | 16-16 | HIGH | The second phrase as its own flex child adds a gap the board does not have. | confirmed | Measured in Playwright WebKit, 1366 by 1024, touch, on a cloned built status item: the board's one text "Update needed · 1 waiting" is 233.25 px wide, the plan's span form 235.47 px (+2.22), the wrapped form 233.25. `app/src/ui/library/BarStatusItem.css:14-16` is `inline-flex` with a 6 px gap; `P/16-16-PLAN.md:119` pins the span as a named test; the boards draw one text node (`S21/update-needed.html`). The conformance box tolerance is 0.5 (`P15/15-offer-conform.mjs:42`), so 16-11 and 16-12 fail five waves later on a file neither lists. Chromium not measured (no headless shell installed). | HIGH |
| N39 | 16-16 | MEDIUM | The link's name leaves out "This device, ", which Mark's recorded answer includes. | confirmed | `S21/README.md:55` (`decide-p16-device-page-name`) and `:108` give the name with the prefix; `P/16-16-PLAN.md:78` says "the prefix is not built" and raises it only at the board check. | MEDIUM |
| N40 | 16-17 | MEDIUM | The Too old panel's Update has no "Updating" look and no notice on a failed draft write. | partial | The board says "Pressed, either reads 'Updating'" (`S21/getting-your-copy.html:1303`); `P/16-17-PLAN.md:113` only calls `take`, and no plan from 16-10 to 16-17 holds the word "Updating". The failed-write half is moot: no pen is mounted during the first copy. | LOW |

#### Wrong or loose citations

1. `16-RESEARCH.md:178` for "Metrics > Row Metrics": the text is at line 176.
2. `tabindex-scan.test.js:22` for the rule against `sc-` classes in `shell.css`: lines 22-23 are the header comment; the rule that fails is at lines 281-287.
3. `app/worker/index.test.js:104-106` for the `/apis` pin: the test is at lines 105-107.
4. Cross-plan summary, item 2: "an inescapable scrim". `Shell.jsx:355-358` closes on Escape and `:703` closes on a tap of the scrim.
5. 16-17, third concern: says the plan omits a spoken line for Too old. The board gives Too old no spoken line.

Citations 1 to 3 are off by a line or two and the cited text exists; 4 and 5 are wrong statements. Every other file and line I opened said what the review claims.

#### Not checked

- The 13 LOW concerns.
- N12 was not run: `@cloudflare/vitest-plugin` is not installed.
- N38 and N21 were measured in WebKit only. Nothing was measured on the iPad; every reading here is device-unverified.
- The review's Strengths sections.

#### Seen while checking, not in the review

- `P/16-10-PLAN.md:108` puts the first-copy gate in `Shell.jsx`; `P/16-PATTERNS.md:210` and `P/16-RESEARCH.md:523` say to keep it out of `App` and `Shell`.
- The bar gains a third writer of the one polite region and a new `joined` state read by `main.jsx`, `Shell.jsx` and `DeviceState.jsx`; neither is checked against `.planning/state-machines/INVENTORY.md` in any plan.

### Verdict on the astra63 review of the Phase 16 plans (lane astra63, gpt-6.3-astra)

Checked by Bishop on 2026-12-13 against the repo at 348bb83b (app/ unchanged from the plans' base 38c7c158).
Paths are relative to /Users/mark/Documents/projects/sprinkles. `16-NN-PLAN.md` means
`.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-NN-PLAN.md`; RESEARCH and CONTEXT are in the same folder.

The review holds 34 HIGH, 46 MEDIUM and 7 LOW concerns. Seven HIGH or MEDIUM concerns repeat another one in the same review
and are scored once (noted in the claim column), which leaves 73 rows. All 73 were checked. The 7 LOW were counted, not checked.

Counts: 53 confirmed, 19 partial, 1 refuted. Severity I give the confirmed rows: 5 HIGH, 26 MEDIUM, 22 LOW.

How it was checked: plan text and repo files read at the cited lines; two probes run (validateStoreFile over damaged copies of the
seed; Fetch Headers whitespace). Read, not run: X13 (wrangler source), X18 (the Workers Vitest plugin is not installed), X39 (Shell
handlers), X70 (not measured here). Nothing was checked on a device or on sprinkl.es.

The "new" column answers: does this finding appear in the Consensus Summary of 16-REVIEWS.md (lines 2648-2710)? It was filled in
after every verdict was set.

| id | plan | reviewer | claim | verdict | evidence | my severity | new |
|---|---|---|---|---|---|---|---|
| X1 | 16-01 | HIGH | The `file-number` answer offered to Mark contradicts D-03 (the data version rises only with a record shape). | partial | `16-01-PLAN.md:111` offers it, not recommended, and its own words name the conflict; `16-CONTEXT.md:89` leaves "whether STORE_SCHEMA_VERSION is tied to the data version" open, so offering it is allowed, but picking it would break `.planning/REQUIREMENTS.md:34`. | LOW | yes |
| X2 | 16-01 | MEDIUM | The D16 sweep misses `product-requirements/README.md`, which still says storage is open. | confirmed | `product-requirements/README.md:22` ends "Storage and synchronization architecture remain open."; the file is in no plan's files_modified, and `16-01-PLAN.md:162` only appends to `.planning/PROJECT.md:123`, which keeps "keeps storage open and governs". | MEDIUM | yes |
| X3 | 16-01 | MEDIUM | The register reads "Settled" and credits Mark's approval while its Status still says proposed. | confirmed | `16-01-PLAN.md:109`: heading and table cell "D16 — Settled", source "Mark's approval, Phase 16", Status "Proposed for Mark's approval"; it lasts only until Task 3 in the same plan. | LOW | yes |
| X4 | 16-02 | MEDIUM | The install into the main checkout is not tied to the reviewed lockfile. | confirmed | `16-02-PLAN.md:120` runs `npm install --no-save jose@6.2.18 @cloudflare/vitest-plugin@1.10.0`; the check at `:124` tests only that two package.json files exist. | LOW | yes |
| X5 | 16-02 | MEDIUM | "No package with an install script is installed" is stronger than what is verified. | confirmed | `16-02-PLAN.md:25` against `:95` (npm view of the two direct packages only) and `:120` (no `--ignore-scripts`); `app/package-lock.json:5111,5402,8838` already carry `hasInstallScript`. | LOW | yes |
| X6 | 16-03 | HIGH | Keeping a draft because its version id is in the copy skips D-04's fit test. | partial | `16-03-PLAN.md:149` defers the fit test to the page, which is what `16-CONTEXT.md:42` says ("reopens as today when ... the existing fit test still passes"); `app/src/domain/draft.js:304-305` shows the page deletes a draft that no longer fits. | LOW | yes |
| X7 | 16-03 | HIGH | A stale kept edit draft blocks Import before anyone visits its version. | partial | The cited code is right (`app/src/ui/Shell.jsx:314`, `app/src/domain/firstVersion.js:50-55`), but `draftMatchesEdit(record)` at `app/src/domain/draft.js:547` takes no version, so no existing fit test would have removed that draft at the copy either; the consequence does not follow. | LOW | yes |
| X8 | 16-03 | MEDIUM | "exportStore's file identical before and after the upgrade" cannot hold. | confirmed | `app/src/store/transfer.js:797` writes `exportedAt: new Date().toISOString()` on each call, and exporting through the repository opens (so upgrades) the store first; `16-03-PLAN.md:172`. The test fails or is flaky as written. | LOW | yes |
| X9 | 16-03 | MEDIUM | `draftFamily` throws on an unknown kind, so the drafts rule needs a guard. | partial | `app/src/domain/draft.js:557-561` throws; but `16-03-PLAN.md:142` already requires "a draft of an unknown kind ... is removed" with a named test, so the plan catches it. | LOW | yes |
| X10 | 16-04 | HIGH | The control scan rejects the raw row buttons in `BarList.jsx`. | confirmed | `app/src/ui/tabindex-scan.test.js:38-45` lists the allowed files, `:191-194` reports any other; `16-04-PLAN.md:96` renders a raw button, `:107` requires the scan to pass, and the scan is not in files_modified. | MEDIUM | no |
| X11 | 16-04, 16-16 | MEDIUM (twice) | The board runner cannot back the "WebKit and Chromium" claims. | confirmed | `.planning/phases/13-the-component-library/13-board-check.mjs:98` imports only `webkit`, `:329` launches only it; `16-04-PLAN.md:26,109,161` and `16-16-PLAN.md:26,106,157` claim both engines from that runner. | MEDIUM | yes |
| X12 | 16-04 | MEDIUM | Escape on the Tools list also reaches the recipe page's pen listener. | confirmed | `app/src/ui/RecipePage.jsx:301-315` cancels an untouched pen on a document keydown; the fly-out stops it in capture at `app/src/ui/Shell.jsx:354-356`; `16-04-PLAN.md:122,129` asks for no such stop. Escape would close the list and the untouched pen together. | MEDIUM | yes |
| X13 | 16-05 | HIGH | MIGRATE PASS can print when no migration was applied. | confirmed | `16-05-PLAN.md:106` spawns wrangler and trusts exit 0; `app/scripts/deploy.mjs:49-51` inherits the terminal; `app/node_modules/wrangler/wrangler-dist/cli.js:121400-121402` returns normally when the prompt is declined. `16-RESEARCH.md:415` had asked for the piped `d.exec`. It bites only when a person runs the deploy in a terminal and answers no; no postcondition is checked. | MEDIUM | yes |
| X14 | 16-05 | HIGH | A migration followed by a failed upload has no recovery procedure. | partial | The order is as said (`app/scripts/deploy.mjs:338-350`), but `16-07-PLAN.md:104` answers 503 "updating" when the central version differs and `16-13-PLAN.md:129` writes that into the update pattern; only the plain "run the deploy again" step is unwritten. | LOW | yes |
| X15 | 16-05, 16-13 | MEDIUM (twice) | A failed migration does not roll back earlier migrations of the same run. | confirmed | `app/node_modules/wrangler/wrangler-dist/cli.js:121314-121315`; `16-13-PLAN.md:129` writes "a failed migration leaves the copy as it was". Phase 16 has one migration, so only the written pattern is wrong. | LOW | yes |
| X16 | 16-05 | MEDIUM | The packages the deploy bundles are outside the staged digest. | confirmed | `16-05-PLAN.md:104` (the list skips the node_modules link); `app/scripts/deploy.mjs:350` bundles again at upload. No gate compares the installed jose with the pin, and X4 installs it with `--no-save`. | MEDIUM | yes |
| X17 | 16-05 | MEDIUM | `cf.mjs` is a broader command runner than the phase needs. | partial | `16-05-PLAN.md:165-166` allows four commands and one SELECT or PRAGMA, refusing all else; the breadth is a matter of taste, not a defect. | LOW | yes |
| X18 | 16-06 | HIGH | Task 1 applies migrations to `env.DB` before Task 2 adds the binding. | confirmed (read, not run) | `16-06-PLAN.md:99` against `:122`; `app/wrangler.jsonc` has no `d1_databases`. The plan foresaw the missing folder, not the missing binding. | MEDIUM | no (the consensus lists it under "not verified by anyone") |
| X19 | 16-06 | HIGH | The `file-number` branch (DATA_VERSION 9) cannot run against a plan that pins 1. | partial | `16-06-PLAN.md:85` allows 9 while the must_haves, the migration and the pin `{ 1, 9, 6, 4 }` at `:147` say 1; it is a flagged assumption and needs Mark to pick the answer that is not recommended. | LOW | yes |
| X20 | 16-06 | MEDIUM | The shape pin compares constants and cannot see an unversioned shape change. | confirmed | `16-06-PLAN.md:147`; `app/src/domain/newRecipe.js:27` holds a second copy of the version constant. True by construction; the plan does not claim more. | LOW | yes |
| X21 | 16-06 | MEDIUM | `(maker_id, seq)` is an ordinary index, so a unique cursor is a convention only. | confirmed | `16-06-PLAN.md:122` "index records_by_seq on (maker_id, seq)"; paging after a seq would skip a record sharing it. Needs a Worker bug to bite. | LOW | yes |
| X22 | 16-07 | HIGH | Header value `0` is 400 by the rule and 426 by the test. | confirmed | `16-07-PLAN.md:104` ("not matching /^[1-9][0-9]*$/ is 400") against `:160` ("426 for 0 and for 2"). | MEDIUM | yes |
| X23 | 16-07 | HIGH | The `" 1"` case never reaches the handler with its space. | confirmed (probe) | `new Headers({ 'X-Sprinkles-Data-Version': ' 1' }).get(...)` returns `"1"` in Node; `16-07-PLAN.md:160` expects 400 for it. | LOW | yes |
| X24 | 16-07 | HIGH | The existing route test pins 404 for `/api` and `/api/x`. | confirmed | `app/worker/index.test.js:98-102`; `16-07-PLAN.md:160` adds a 403 case and does not say the table changes. The file is in files_modified, so the fix is in reach. | LOW | yes |
| X25 | 16-07 | MEDIUM | During a deploy a 426 can name the old Worker's version. | partial | The order is as said (`16-07-PLAN.md:104`), but a device on a newer data version cannot exist before the upload that serves its build; only a rollback reaches it. | LOW | yes (the consensus refutes a different order claim) |
| X26 | 16-07 | MEDIUM | "No makers row appears" does not show that no query ran. | confirmed | `16-07-PLAN.md:160`: the test can fail only for an insert. | LOW | yes |
| X27 | 16-07, 16-08 | MEDIUM and HIGH | The `seq 0, total 0` state test goes red when 16-08 seeds before every route. | confirmed | `16-07-PLAN.md:106` against `16-08-PLAN.md:115`; `app/worker/api.workers.test.js` is not in 16-08's files_modified. | MEDIUM | no |
| X28 | 16-08 | HIGH | The generated seed drops `addedIn`, which the researched algorithm needs. | partial | `16-08-PLAN.md:115` writes `{ tbl, id, body }` where `16-RESEARCH.md:369,383` use `addedIn`; but the plan's guard plus ON CONFLICT DO NOTHING still add only new records. What is lost is the numbering (X30). | LOW | yes |
| X29 | 16-08 | HIGH | A repeat request still sends the maker INSERT, against "issues no write". | confirmed | `16-07-PLAN.md:104` (INSERT ... ON CONFLICT DO NOTHING, then SELECT, on every request) against `16-08-PLAN.md:38,140`. A statement recorder around `ensureSeeded` alone would pass while the request writes. | MEDIUM | yes |
| X30 | 16-08 | MEDIUM | A later seed cannot give "the next seq" from "m.seq plus the record's place". | confirmed | `16-08-PLAN.md:115` against `:141`: a maker at 39 given the full 40-record seed gets seq 79 for the new record, not 40. | MEDIUM | yes |
| X31 | 16-08 | MEDIUM | "Above about 45 records needs chunking" contradicts the research. | confirmed | `16-08-PLAN.md:102` against `16-RESEARCH.md:166` ("a db.batch() call counts as a single query"). No effect at 39 records. | LOW | yes |
| X32 | 16-09 | HIGH | `validateStoreFile` does not show the copy is complete or coherent before the replace. | confirmed (probe) | Run against the seed: full, one recipe removed, one batch removed, one version removed, a duplicate version, two versions with one Sheet code, and an empty copy all return `ok: true`. `app/src/store/transfer.js:672-675` says why; `16-09-PLAN.md:28,107` rest the replace on it. | HIGH | no |
| X33 | 16-09 | HIGH | The paging loop checks no total, no advancing cursor and no unique keys. | confirmed | `16-09-PLAN.md:107`: page "until next is false", then validate; nothing compares received with total. Same root as X32, so one fix; the HIGH is carried there. | MEDIUM | yes (as a detail; its root is X32) |
| X34 | 16-09 | HIGH | The "two-device" test is two tabs on one database. | partial | `app/src/store/db.js:91` always opens DB_NAME, and `16-RESEARCH.md:438` did ask for differently named databases; but `16-09-PLAN.md:132` says "two repositories over one database" and separate devices are covered in workerd (16-08) and in the WebKit walk (16-13). | LOW | yes |
| X35 | 16-09, 16-17 | MEDIUM and HIGH | "Failure on page 2" has no second page: limit 200, 39 records. | confirmed | `16-09-PLAN.md:107,130` and `16-17-PLAN.md:87`; the fake has no page cap. The test fails loudly (it ends Ready), so it is found on the first run. | LOW | yes |
| X36 | 16-09, 16-17 | MEDIUM (twice) | A readiness failure after the commit could be reported as "nothing changed". | partial | `16-09-PLAN.md:29,134` already end such a run "ready" with offline false, and `16-17-PLAN.md:110` tests that Ready; only a rejected readiness promise has no named case. | LOW | yes |
| X37 | 16-09 | MEDIUM | The rewritten network gate cannot see a call made through `fetchFn`. | confirmed | `16-09-PLAN.md:107` calls through an injected `fetchFn`; the gate at `:157` and `app/tests/hosting-repo.test.js:50` match the text `fetch(`. The literal-path rule checks nothing in the real call. | MEDIUM | no |
| X38 | 16-10, 16-17 | HIGH (twice) | The panel's policy link leads back to the panel. | confirmed | Board link `href="/privacy"` at `.planning/sketches/021-sync-in-the-bar/getting-your-copy.html:1303`; `16-17-PLAN.md:114` puts the panel at `/privacy` too; `app/src/ui/library/TextLink.jsx:53` is a router link. A design answer for Mark. | HIGH | no |
| X39 | 16-10 | HIGH | Places stays in the reduced bar while the nav it controls is left out. | confirmed (read, not run) | `16-10-PLAN.md:108`; `app/src/ui/Shell.jsx:600` `aria-controls="places"`; `:697` sets main inert while open; `:363` reads `navRef.current.querySelectorAll` with no guard, so Tab throws. The board draws the button with no nav. | HIGH | no |
| X40 | 16-10 | HIGH | The dev config's assets path is wrong if copied from production. | confirmed | `16-10-PLAN.md:134` "the assets block as the production config's" (`./dist`, `app/wrangler.jsonc:9`) inside `worker-dev/`, while it corrects migrations_dir to `../worker/migrations`. wrangler dev fails to start, so it is found at once. | LOW | yes |
| X41 | 16-10 | MEDIUM | `npm run dev` has no API, so no profile gets past the panel. | confirmed | `app/package.json:7`, `app/vite.config.js` (no proxy); `16-RESEARCH.md:521-523` asked for a bypass under `import.meta.env.DEV` and no plan has it. | MEDIUM | no (the consensus rates it HIGH) |
| X42 | 16-10 | MEDIUM | The shell's kept-edit name can be stale after the replace. | confirmed | `app/src/ui/Shell.jsx:323-334` reads drafts only on a change of pathname or location.state; Start to the same address re-reads nothing. A removed edit draft keeps refusing Import until the next route change. | LOW | yes |
| X43 | 16-10 | MEDIUM | "Nothing was changed" is not true of a fresh profile, which was seeded at boot. | partial | `app/src/store/seed.js:36-46` does run first, but it writes the seed, not the maker's records; the sentence stays true of what the maker owns. | LOW | yes |
| X44 | 16-11 | HIGH | The waiting count refreshes on `storeRevision`, which a Save never changes. | confirmed | `16-11-PLAN.md:98`; the only writer is `app/src/ui/Shell.jsx:576`, after an Import; the saves at `RecipePage.jsx:436`, `useVersionPen.js:215`, `useBatchRecording.js:451,480` and `CreationPage.jsx:780` do not touch it. The must_have at `16-11-PLAN.md:31` cannot hold. | HIGH | no |
| X45 | 16-11 | HIGH | `DeviceStateProvider` is never given a mount point. | partial | True of `16-11-PLAN.md:98`, but `app/src/router.jsx` (its `App`) is in files_modified and is an obvious mount; an executor's choice, tangled only with X44. | LOW | yes |
| X46 | 16-11, 16-17 | MEDIUM (twice) | Update pressed from a page does not share busy or the refusal notice with the bar. | confirmed | `app/src/ui/useNewBuild.js:15-16` holds busy and refused per hook; the refusal line is only in `app/src/ui/Shell.jsx:468-471`; `16-11-PLAN.md:98` and `16-17-PLAN.md:120` call `take` directly. | MEDIUM | no |
| X47 | 16-11 | MEDIUM | A reload with no connection forgets that the device is behind. | confirmed | `16-11-PLAN.md:27,98,122`: checked once on open, every answer but 426 is "unknown", nothing is kept. Phase 16 sends nothing, so only the status item is lost. | LOW | yes |
| X48 | 16-11 | MEDIUM | DEV_DATA_VERSION 2 alone offers no new build for the conformance run. | partial | True, but `16-11-PLAN.md:154` builds on `15-offer-conform.mjs`, which makes a second build (`.planning/phases/15-sprinkles-opens-with-no-connection/15-offer-conform.mjs:318`). | LOW | yes |
| X49 | 16-12 | HIGH | Existing fly-out tests pin Import and Export as buttons at 1024. | confirmed | `app/src/ui/Shell.flyout.test.jsx:332-333` and `:425-432`; the mock at `:35-40` answers any max-width query, so 1099.98 is true at 1024; `16-12-PLAN.md:93` runs the file and does not list it in files_modified. | MEDIUM | yes |
| X50 | 16-12 | HIGH | Import from the Tools list is not required to go through `chooseImportFile`. | confirmed | `16-12-PLAN.md:90` "opens the hidden file input"; the refusals for an open pen and kept drafts are in `app/src/ui/Shell.jsx:483-506`; no behaviour line at `16-12-PLAN.md:109-116` tests them from Tools. | MEDIUM | no |
| X51 | 16-12 | MEDIUM | Focus restoration does not account for Tools. | refuted | `16-12-PLAN.md:28` and the Task 2 behaviour at `:113` already require the error panel's Close to put focus on Tools. | - | - |
| X52 | 16-12 | MEDIUM | The phone hiding rule does not cover the new pieces. | partial | `16-12-PLAN.md:90` renders Tools only "not below 724"; the status item has no such rule (`16-11-PLAN.md:98`) and `app/src/styles/shell.css:1301` hides only `.shell__place`. | LOW | no |
| X53 | 16-13 | HIGH | "Reload" after swapping the server keeps the old build. | confirmed | `app/sw/sw.js:7-9` (no skipWaiting, no claim) and `:33-35`; `16-13-PLAN.md:106` says reload, then asserts database 11. The walk fails loudly. | MEDIUM | no |
| X54 | 16-13 | HIGH | The walk's end state cannot tell a kept upgrade from a destructive one. | partial | True of the records at `16-13-PLAN.md:106`, but the kept draft reopening is asserted there and record preservation is proved in `16-03-PLAN.md:172` (fake-indexeddb, not WebKit). | LOW | yes |
| X55 | 16-13 | MEDIUM | The second identity gets the same 39 seed records, so counts prove little. | partial | `16-13-PLAN.md:106`; isolation with a changed record is tested in workerd (`16-08-PLAN.md:44`). | LOW | yes |
| X56 | 16-13 | MEDIUM | Nothing shows the app "says so" when a device's upgrade fails. | confirmed | `.planning/REQUIREMENTS.md:36` ends "that device's copy is left as it was and the app says so"; `app/src/main.jsx:49` says only "Couldn't open your recipes. Try reloading."; no plan names the words or a test. | MEDIUM | yes |
| X57 | 16-14 | HIGH | An existing database named sprinkles is adopted by name. | confirmed | `16-14-PLAN.md:130`. The likely case is a re-run of this same plan, and a clashing table would fail MIGRATE. | LOW | yes |
| X58 | 16-14 | HIGH | The export row expects "a file named for today". | confirmed | `16-14-PLAN.md:90` against `app/src/ui/Shell.jsx:430` (`sprinkles-store.json`, every time). A wrong Expect line on the hard gate before the replace, and every device's file has one name. | MEDIUM | yes |
| X59 | 16-14 | HIGH | The export gate counts devices, not copies, and says nothing of drafts. | confirmed | `16-14-PLAN.md:90` "on each device"; `app/src/ui/PrivacyPage.jsx:53` says the Home Screen app and the Safari tab keep separate copies; `app/src/store/repository.js:432-433` keeps drafts out of the file. | MEDIUM | yes |
| X60 | 16-14 | MEDIUM | A phone cannot export. | confirmed | `app/src/styles/shell.css:1301-1303` hides the tools below 724 and `app/src/ui/Shell.jsx:763-765` keeps them out of More; the row at `16-14-PLAN.md:90` has no line for it. | MEDIUM | yes |
| X61 | 16-14 | MEDIUM | Mark's exported answer is never written to 16-RECORD.md. | confirmed | `16-14-PLAN.md:130` records provisioning values only; `16-15-PLAN.md:112` has the orchestrator check 16-RECORD.md for "Mark's exported answer" before the deploy. | MEDIUM | yes |
| X62 | 16-15 | HIGH | The inside check does not meet criterion 4's "scripted requests ... inside the login". | partial | `16-15-PLAN.md:92` is a hand check of `/api/state`, not a script (`.planning/ROADMAP.md:292`); but a hosted request inside the login cannot be made unverifiable, and the refusals are scripted in workerd (`16-07-PLAN.md:160`). | MEDIUM | no |
| X63 | 16-15 | HIGH | The hosted device rows skip the step from the installed Phase 15 build. | confirmed | `16-15-PLAN.md:92`: `check-first-copy-mac` and the iPad rows go from sign-in to "Getting your copy"; `app/sw/sw.js:7-9` keeps a visited device on the old build until Update is pressed. The rows are walked in a fresh WebKit context (`16-15-PLAN.md:94`), which cannot show this. Mark's devices would fail at the second step. | HIGH | yes |
| X64 | 16-15 | HIGH | The plan can finish with A1, A3 and A5 open. | partial | `16-15-PLAN.md:135` says so itself ("Open at UAT"); end-of-phase UAT is the project's way, not a gap. | LOW | yes |
| X65 | 16-15 | MEDIUM | A1 has no row and no query. | confirmed | `16-08-PLAN.md:101` hands A1 to 16-14, which has no step for it; `16-15-PLAN.md:92,135` hold no row or query that counts rows written. | LOW | yes |
| X66 | 16-15 | MEDIUM | A median CPU figure does not answer A5. | confirmed | `16-15-PLAN.md:92` asks for the median over all requests; `16-RESEARCH.md:618` is about the 255 KB copy answer. A copy over the limit would fail on screen anyway. | LOW | yes |
| X67 | 16-15 | MEDIUM | The phase check drops Phase 15's `--pens`, offer and policy conformance and two board specs. | confirmed | `.planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh:89-105` against the list at `16-15-PLAN.md:88`. | MEDIUM | no |
| X68 | 16-15 | MEDIUM | The record checks test that text exists, not what happened. | confirmed | `16-15-PLAN.md:120` and `:138`: greps for a row id and for headings. | LOW | yes |
| X69 | 16-16 | MEDIUM | The built link name drops "This device", which Mark's answer names. | confirmed | `.planning/sketches/021-sync-in-the-bar/README.md:55` ("The link's name is the page's and the bar's words") and `:108`; `16-16-PLAN.md:76` leaves the prefix out as a flagged assumption for Sid. A recorded answer set aside without a gate. | MEDIUM | yes |
| X70 | 16-16 | MEDIUM | The second-phrase span becomes its own flex item and adds a gap. | confirmed (not measured here) | `app/src/ui/library/BarStatusItem.css:14-16` (inline-flex, gap `--gap-xs`, 6px); `16-16-PLAN.md:122`. The conformance scripts would catch it. | LOW | no (the consensus measured it and rates it MEDIUM) |
| X71 | 16-16 | MEDIUM | `/components` gets no specimen of the `second` prop. | confirmed | The status specimens are in `app/src/ui/ComponentsActions.jsx:280-293`, each one string; the file is not in `16-16-PLAN.md:8-15`. | LOW | yes |
| X72 | 16-17 | MEDIUM | The polite region already carries "Update ready." and no precedence is set. | confirmed | `app/src/ui/Shell.jsx:589-591` derives the region's one string from the offer; `16-17-PLAN.md:24,120` add four lines through it. Too old with a build offered is a drawn state where both want it. | MEDIUM | no |
| X73 | 16-17 | MEDIUM | A reload between the commit and Start skips Ready. | confirmed | `16-10-PLAN.md:108`: a sync-state row means joined, and it is written before Ready shows. The device then opens the app with its copy; harmless. | LOW | yes |

#### Merged duplicates (scored once)

- X11: 16-04 "two-engine claim" and 16-16 "board test cannot establish both engines".
- X15: 16-05 "partial rollback" and 16-13 "update pattern overstates rollback".
- X27: 16-07 "state test becomes obsolete" and 16-08 "existing state test will become red".
- X35: 16-09 "no reachable second page" and 16-17 "may never reach page two".
- X36: 16-09 "post-commit failures" and 16-17 "commit/readiness boundary needs a failure test".
- X38: 16-10 "policy link unreachable" and 16-17 "policy action conflicts with the outlet gate".
- X46: 16-11 "useNewBuild calls do not share state" and 16-17 "panel's Update press".

#### Wrong citations

None found. Every file and line cited in a HIGH or MEDIUM concern exists and says what the reviewer reports (the citations inside
the Strengths lists were not all opened). Two slips of attribution, not of citation:

- X34: the "promised two-device test" is promised by `16-RESEARCH.md:438`, not by 16-09, whose line 132 says "one database".
- X1: `16-CONTEXT.md:32-36` is quoted as settling the point, while `16-CONTEXT.md:89` leaves the tie to the export file's number open.

#### Where my severity differs from the earlier consensus

- X41 (no local serving): MEDIUM here, HIGH there. X70 (second phrase width): LOW here, MEDIUM there. X72 (polite region): MEDIUM
  here; the consensus HIGH is a wider form (Shell.jsx missing from 16-17's files) that this reviewer did not raise.

#### Not checked

- The 7 LOW concerns (16-01, 16-02, 16-03 twice, 16-04, 16-12, 16-16).
- Anything on the iPad, the Mac's Safari or sprinkl.es.
- X18 was not run: `@cloudflare/vitest-plugin` is not installed.

### Verdict on the steered fable review (run with an added severity instruction) of the Phase 16 plans

Checker: Bishop. Date: 2026-12-13. Repo at 348bb83b, tree clean before and after. Read-only: nothing in the repo was written. Probes ran in memory (`node -e`), nothing saved.

Review scored: `/private/tmp/claude-501/s/890711166224/scratchpad/review16/gsd-review-fable.md` (434 lines). It reports HIGH 0, MEDIUM 10, LOW 38. Counted by grep: 0, 10, 38. The counts are right.

Plan paths below are under `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.

#### Part 1: the ten MEDIUM concerns

| id | plan | reviewer | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| F1 | 16-08 | MEDIUM | D-02's "only what is new" is under-specified: `addedIn` dropped from the seed records, `seq` taken from "the record's place", the UPDATE's `seq` value unstated; a rev 2 run could give seq 79 and later reuse a seq. | partial | `16-08-PLAN.md:115` against `16-RESEARCH.md:363-373` and `:383`. The plan does drop `addedIn` and does not say what the UPDATE sets `seq` to. But ON CONFLICT DO NOTHING makes `addedIn` unnecessary for correctness, the research itself accepts gaps (`16-RESEARCH.md:382`, and its own code gives 79 in the same case), and the plan's Task 2 test "with the next seq" (`16-08-PLAN.md:141`) pins the numbering. The seq-reuse scenario is conjecture; SEED_REV stays 1 in this phase. | LOW |
| F2 | 16-09 | MEDIUM | The rewritten network gate matches direct `fetch(` calls only, so a call through the injected `fetchFn` and a bare `fetch` reference in a UI file both pass. | confirmed | `app/tests/hosting-repo.test.js:50`, `16-09-PLAN.md:107` and `:158`, `16-10-PLAN.md:108`. Measured: the gate's regex returns no match for `fetchFn('https://evil.example/x')`, for `fetchFn: fetch` and for `{ fetchFn = fetch }`; it matches only `fetch(`. The four planted breaches all use the direct form. | MEDIUM |
| F3 | 16-09 | MEDIUM | `validateStoreFile` is shape-only, and `runFirstCopy` does not require `received === total`, so the one destructive replace has no completeness check. | confirmed | `app/src/store/transfer.js:686-735` (cross-record gates live in `importStore`, `:827-881`), `16-09-PLAN.md:28` and `:107`. Probe on the real seed (8, 19, 12): `ok: true` for an orphan version, an orphan batch, a duplicate Sheet code, a duplicate version id, 5 of 19 versions, and an empty copy. An empty or cut copy would be applied and the device marked joined, with no re-copy in this phase. | HIGH |
| F4 | 16-10 | MEDIUM | A device that already holds recipes is locked out of them (panel on every route, no Export) until a copy succeeds; offline at the first open of the new build it shows only "Couldn't finish"; not put to Mark. | partial | `16-10-PLAN.md:29`, `app/sw/sw.js:7-9`. The facts hold. The reduced bar and the panel in the page's place are approved (`16-CONTEXT.md:151`; board `getting-your-copy.html` "If it stops"; decision 4, `ROADMAP.md:93`), and criterion 2 promises offline only after the copy (`ROADMAP.md:290`). What is left open is narrow: the board's reason for the bare bar is "there is no copy yet", which is false for an existing device, and Phase 15's offline promise lapses between the new build and the first copy. | MEDIUM |
| F5 | 16-10 | MEDIUM | `npm run dev` and `vite preview` have no `/api`; the research asked for a bypass under `import.meta.env.DEV`; no plan builds it or names a replacement. | confirmed | `16-RESEARCH.md:521-523`, `app/tests/hosting-repo.test.js:55-59`. `grep -i 'env\.DEV\|run dev\|preview\|bypass'` over all 17 plans finds nothing relevant (one unrelated hit at `16-10-PLAN.md:134`). The project's own commands and the device-UAT convention (`.claude/CLAUDE.md` Conventions) then end at "Couldn't finish". The phase's own walks are unaffected (they use the dev entry). | HIGH |
| F6 | 16-11 | MEDIUM | The waiting count is "refreshed when the store revision changes", but that revision moves only after an Import; a Save moves nothing, so the plan's own behaviour cannot pass. | confirmed | `app/src/ui/Shell.jsx:255`, `:576` (the only writer), `:720`; `16-11-PLAN.md:98` and `:122`. The revision is Shell state handed down by Outlet context, so a provider above Shell cannot read it either. The executor must invent a store-change signal, a state-management choice the working agreement says to surface. | HIGH |
| F7 | 16-14 | MEDIUM | `check-export-before-copy` counts devices, not copies; a Safari tab and a Home Screen app hold separate copies, and below 724 there is no Export. | confirmed | `16-14-PLAN.md:90`, `app/src/ui/PrivacyPage.jsx:48`, `:54`, `:60`, `app/src/ui/Shell.jsx:763-765`. The row's one step cannot be done on the iPhone, and its Expect ("a file named for today") is wrong: `app/src/ui/Shell.jsx:430` names it `sprinkles-store.json`. The stake depends on what the devices hold; not checked. | MEDIUM |
| F8 | 16-15 | MEDIUM | A3, the AUD value and A5 are first measured after the deploy, and the first row joins a device before `check-api-inside`; a device at database 11 cannot go back. | confirmed | `16-15-PLAN.md:92` (row order: mac, iPad landscape, iPad portrait, then `check-api-inside`), `16-03-PLAN.md:115`, `app/sw/routes.js:10` (`/api/state` can be opened without the worker). Nothing on the device is lost if the API fails; the fix is forward only. | MEDIUM |
| F9 | 16-17 | MEDIUM | A sign-in that has run out ends as "Couldn't finish ... Check the connection", and Try again cannot succeed; a reload is answered from the precache. | confirmed | `16-09-PLAN.md:129` (`signedOut` is named), `16-17-PLAN.md:22` and `:87` (one Stopped state), `app/sw/sw.js:27-31`, `15-10-SUMMARY.md:98`. "Sign in again" is Phase 17's (`16-CONTEXT.md:16`). The window is narrow, as the reviewer says: a build installed before the session ends and taken after. | LOW |
| F10 | 16-17 | MEDIUM | The panel's lines go "through the shell's polite region" but `Shell.jsx` is not in 16-17's files, and 16-11 edits `Shell.jsx` in the same wave. | confirmed | `16-17-PLAN.md:5-10`, `:24`, `:120`; `16-11-PLAN.md:5`, `:13`, `:31`; `app/src/ui/Shell.jsx:590-592` (one element, one expression). Plan 16-10 (wave 5) gives the panel no way to reach the region. Two executors in one wave meet on the same JSX expression, or 16-17 adds a second region the Phase 15 tools do not read (`15-offline-walk.mjs:328`). | HIGH |

Counts: confirmed 8, partial 2, refuted 0. No HIGH in the review. LOW concerns: 38, not verified in this part.

### Wrong citations

None found in the ten MEDIUM concerns. Every repo `path:line` was opened, and every "task file :N" was read in `/private/tmp/claude-501/s/890711166224/scratchpad/review-prompt-16.md` (lines 72, 849-859, 1007-1009, 1721, 2743, 2769, 3160, 4439): each holds what the review says. Two are loose by a line or two and still right: `transfer.js:686-733` (the function ends at 735), and `PrivacyPage.jsx:48`, `:60` (the plainest sentence is `:54`).

#### Part 2: the eight confirmed HIGH findings

| # | HIGH finding | fable | review line | severity it gave |
|---|---|---|---|---|
| 1 | Waiting count has no working trigger (16-03, 16-11) | found | 262 (also 67) | MEDIUM (LOW at 67) |
| 2 | `validateStoreFile` passes a broken copy (16-09) | found | 211 | MEDIUM |
| 3 | No local or preview serving once the panel gates every route | found | 236 (also 306, 237) | MEDIUM (LOW at 306, 237) |
| 4 | `components-ring.test.js` breaks the full suite (16-10) | missed | none | none |
| 5 | The panel's policy link leads back to the panel (16-10, 16-17) | found | 394 | LOW |
| 6 | Places stays while its nav is left out (16-10) | missed | none | none |
| 7 | One polite region, two plans in one wave (16-11, 16-17) | found | 393 (also 263, 410) | MEDIUM (LOW at 263) |
| 8 | A device on the Phase 15 build serves it until Update, so the hosted rows in 16-15 do not reach "Getting your copy" as written | missed for 16-15 | 305 names the mechanism for 16-13's walk only (LOW); 235, 326 and 347 cite `sw.js:7-9` and read it the other way, as the copy starting by itself | none for 16-15 |

Raised 5 of 8: four at MEDIUM, one at LOW, none at HIGH. Missed entirely: 4 and 6. For 8 it knew the mechanism and did not apply it to `16-15-PLAN.md:92`.

One of its strengths lines sits against a confirmed consensus finding: line 84 reads `tabindex-scan.test.js:219-221` as clearing the Bar list, and did not see the raw-button rule (consensus concern 4).

#### New findings: true, and not in the consensus section or the eighth finding

Each was checked against the plan text and the code unless marked.

From the MEDIUM concerns:

| plan | finding | fable line | evidence | my severity |
|---|---|---|---|---|
| 16-14 | The export row counts devices, not copies; the iPhone has no Export; its Expect line names the wrong file. | 326, 327 | `16-14-PLAN.md:90`; `app/src/ui/PrivacyPage.jsx:54`; `app/src/ui/Shell.jsx:430`, `:763-765` | MEDIUM |
| 16-15 | `check-api-inside` is not ordered before the first device joins; a failed API in production is fix-forward only. | 347 | `16-15-PLAN.md:92`; `16-03-PLAN.md:115` | MEDIUM |
| 16-10 | An existing device opened offline after the new build takes over shows only "Couldn't finish", with no Export (partial: the panel and bar are approved; this case was not put to Mark). | 235 | `16-10-PLAN.md:29`; `app/sw/sw.js:7-9`; `16-CONTEXT.md:151` | MEDIUM |
| 16-17 | A signed-out first copy ends at "Couldn't finish" with connection advice, and Try again cannot work. | 392 | `16-09-PLAN.md:129`; `16-17-PLAN.md:87`; `app/sw/sw.js:27-31` | LOW |
| 16-08 | The seed's `seq` rule and the UPDATE's value are unstated (partial: the plan's own test pins "the next seq"). | 185 | `16-08-PLAN.md:115`, `:141`; `16-RESEARCH.md:382` | LOW |

From the LOW concerns:

| plan | finding | fable line | evidence | my severity |
|---|---|---|---|---|
| 16-07 | An existing test expects 404 for `/api/x` and `/api`; after Task 1 they answer 403. The plan says "add", and Task 1's verify runs the worker project only, so it first fails in Task 3. | 163 | `app/worker/index.test.js:98-99`; `16-07-PLAN.md:109`, `:160` | LOW (certain red, one-line change, file is listed) |
| 16-08 | The scan "every SQL string literal that names records also names maker_id" runs over `seed.generated.js`, whose text holds "records" 13 times and `maker_id` 0 times (measured on the seed JSON). | 186 | `16-08-PLAN.md:170`; `app/src/data/library.js:227` | LOW (certain false failure if built as written) |
| 16-07 | The maker is found by INSERT ... ON CONFLICT DO NOTHING on every verified request, where the research sends a write only when the maker is missing or behind; it also sits against 16-08's "issues no write" truth. | 164 | `16-07-PLAN.md:104`; `16-RESEARCH.md:376-378`; `16-08-PLAN.md:37`, `:140` | LOW |
| 16-02 | The plugin also brings `zod` 4.6.6 and `cjs-module-lexer` 1.2.3 (registry read; neither is in the lockfile); the script check covers the two named packages only, Task 3 installs with scripts on, and the plugin has no wrangler peer, so the wrangler stop rule tests nothing. | 44 | `16-02-PLAN.md:79`, `:95`, `:119`; `app/package-lock.json` (0 entries for either) | LOW |
| 16-03 | The prohibition says "No module but repository.js imports idb"; the importer is `db.js`, and a test enforces that. | 65 | `16-03-PLAN.md:44`; `app/src/store/db.js:1`; `app/src/store/library.test.js:262` | LOW |
| 16-08 | The flagged assumption "39 records fit the 50 queries ... above about 45 needs chunking" contradicts the research: a batch is one query. | 188 | `16-08-PLAN.md:102`; `16-RESEARCH.md:166` | LOW |
| 16-16 | "The privacy page is unchanged" is shown by an empty diff of `PrivacyPage.jsx`, a check that cannot fail: the change is in `ReadingLayout.jsx`. The undated branch has no unit test. | 372, 371 | `16-16-PLAN.md:104`, `:7-13`; `app/src/ui/library/pieces.test.jsx:374` | LOW |
| 16-10 | "The existing Shell tests pass unchanged" forces `useFirstCopy` to answer joined with no provider mounted, so a missing provider in the app would skip the first copy silently (a new implicit default state). | 239 | `16-10-PLAN.md:118`; `app/src/ui/Shell.test.jsx:26-27` | LOW |
| 16-04 and seven more | 16-02 says `npm --prefix app` has hung in linked worktrees; eight plans' verify lines use it (16-04, 07, 10, 11, 12, 13, 16, 17; counted). The hang itself was not reproduced. | 89 | `16-02-PLAN.md:97` | LOW |
| 16-05 | `cf.mjs` allows "one SELECT or PRAGMA" and claims no write; a PRAGMA can write. | 112 | `16-05-PLAN.md:38`, `:165` | LOW |
| 16-06 | `VERSION_SCHEMA_VERSION` has a private duplicate the shape pin does not read. | 141 | `app/src/domain/newRecipe.js:27`; `app/src/data/olive-oil.js:14` | LOW |
| 16-10 | The dev config takes the assets block "as the production config's" (`./dist`), which does not exist from `app/worker-dev/`; the migrations path is written `../worker/migrations`. | 238 | `16-10-PLAN.md:134`; `app/wrangler.jsonc:9` | LOW |
| 16-15 | `check-worker-cpu` reads the median, while the limit bites on the heaviest request. | 350 | `16-15-PLAN.md:92` | LOW |
| 16-05 | The real-bundle test runs wrangler inside the default suite and so inside every deploy's tests gate; MIGRATE runs with inherited stdio. | 114, 113 | `16-05-PLAN.md:29`; `app/scripts/deploy.mjs:49-52`, `:203-205` | LOW |
| 16-12 | Import "opens the hidden file input after the list closes"; today the picker opens inside the click. Plan text and code confirmed; whether WebKit refuses a deferred picker was not measured and is device-unverified. | 284 | `16-12-PLAN.md:90`; `app/src/ui/Shell.jsx:483-507` | LOW |

#### Not checked

- The other LOW concerns were not verified: lines 22, 24, 66, 90, 139, 140, 212, 283, 348. Lines 23 and 139 look partly handled by the plans (`16-01-PLAN.md:38` and `:208` route PRODUCT.md through the orchestrator; `16-06-PLAN.md:99` allows a fake ASSETS). Line 283 is conditional on the executor adding a seventh `@media` block (`app/src/styles/shell.test.js:161` does pin six).
- LOW concerns that overlap the consensus were not re-scored: lines 67, 115, 187, 237, 240, 263, 305, 306, 349.
- Nothing was run in a browser; no test suite, build, wrangler or Playwright run. Nothing on the iPad or on sprinkl.es. The eight HIGH findings were taken as confirmed, as instructed, and not re-verified.
- What Mark's devices hold, which sets the stake of F4 and F7.

### Verdict on the fable2 review of the Phase 16 plans

Checked by Bishop on 2026-12-13 against /Users/mark/Documents/projects/sprinkles at 2612cb4e (app/ and the plans as at 2558297c). Read-only. Nothing under app/ for this phase exists, so nothing was measured in a browser; every verdict is plan text against current code, plus the installed wrangler 4.169.0 (help text and its bundled handler code) and public npm registry metadata for the two new packages.

The review holds 4 HIGH, 29 MEDIUM and 25 LOW concerns. Five MEDIUM concerns repeat another concern in the same review and are scored with it, so 28 rows are scored.

Paths: plans are in .planning/phases/16-the-central-store-and-each-device-s-first-copy/ (written 16-NN below); app paths are under /Users/mark/Documents/projects/sprinkles/.

#### Part 1: HIGH and MEDIUM concerns

| id | plan | reviewer | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| R1 | 16-01 | MEDIUM | The `file-number` option is offered to Mark but later plans hardcode data version 1 and 2, and only `table-per-kind` has a stop. | confirmed | 16-01-PLAN.md:137,162; 16-06-PLAN.md:32,85,148; 16-07-PLAN.md:160; 16-11-PLAN.md:155; 16-15-PLAN.md:27,90. 16-06 names the 9 case in one flagged line while its own truths and four other places pin 1. "Reopens locked D-03" is arguable: 16-CONTEXT.md:89 leaves the tie to the file number to Claude, though the option's own words break D-03's "rises only when a record's shape changes" (16-CONTEXT.md:32). Bites only if Mark picks the option not recommended. | LOW |
| R2 | 16-02 | MEDIUM | Task 3 runs `npm install --no-save` in the main checkout, whose lockfile lacks the pins, so transitive versions resolve fresh and scripts run. | partial | 16-02-PLAN.md:119 is as quoted, with no `--ignore-scripts`. The consequence does not show up for these pins: the registry lists the plugin's dependencies as exact versions (zod 4.6.6, esbuild 0.28.2, miniflare 5.20261127.0-beta, cjs-module-lexer 1.2.3), and esbuild and miniflare are the versions app/package-lock.json already holds. | LOW |
| R3 | 16-02 | MEDIUM | The install-script prohibition covers only the two named packages; workerd and esbuild carry postinstall scripts and the plugin may pull other versions. | partial | 16-02-PLAN.md:25 checks two packages only; app/package-lock.json marks esbuild 0.28.2 and workerd 1.20261127.1 hasInstallScript. But the plugin pins the same esbuild and miniflare (whose workerd pin is the locked one), and the two packages it adds have no install script (npm view). The "may pull" did not hold. | LOW |
| R4 | 16-02 | MEDIUM | Task 3's verify tests only that two package.json files exist, not their versions. | confirmed | 16-02-PLAN.md:124 (`test -f` on both, then a clean status). The production bundle reads jose from this folder (16-05-PLAN.md:27). Same fix as R9. | LOW |
| R5 | 16-03 (and 16-14) | MEDIUM, twice | Drafts on device-only versions are removed, Export never carries drafts, and the export-first row does not tell Mark. | confirmed | app/src/store/repository.js:430-433 (the drafts store is not read); 16-14-PLAN.md:90 (the row's steps name no draft). The removal itself is Mark's D-04 (16-CONTEXT.md:43); only the row's words are missing. | LOW |
| R6 | 16-03 | MEDIUM | The 10 to 11 upgrade is one-way; a bad first deploy is fix-forward only. | confirmed | app/src/store/db.js:8,91 opens at a fixed version; no plan names a rollback (no hit for rollback in 16-03, 16-13, 16-15). True of every earlier bump too; the new stores are guarded creates. | LOW |
| R7 | 16-05 | MEDIUM | `d1 info DB` will likely fail because `d1 info` takes a name only. | refuted | The help text is quoted correctly ("The name of the DB"), but the installed handler calls `getDatabaseByNameOrBinding` (app/node_modules/wrangler/wrangler-dist/cli.js:120739, lookup at :120049-120051), so a binding resolves. See the note under the table for a different way the 16-14 fallback fails. | n/a |
| R8 | 16-05 | MEDIUM | A10 (unattended migration) is first tested on production; a prompt would hang the deploy. | partial | True that no `-y/--force` is passed and that 16-05-PLAN.md:85 leaves A10 to the first real deploy; app/scripts/deploy.mjs:50 inherits stdin. But wrangler's `confirm` answers yes by itself when not interactive (cli.js:35884-35888), which is how Claude runs deploys. A terminal run prompts and waits for an answer; it does not hang unseen. | LOW |
| R9 | 16-05 | MEDIUM | Nothing gates what the staged node_modules link points at. | confirmed | app/scripts/deploy.mjs:192-194 (gate 8 tests the wrangler binary only), :264 and :345 (digest of staged files); 16-05-PLAN.md:104 has list skip the link. The jose that is bundled for the sign-in check is whatever sits in app/node_modules. | MEDIUM |
| R10 | 16-06 | MEDIUM | `records_by_seq` is not unique, so cursor paging skips a row if two share a seq. | confirmed | 16-06-PLAN.md:122 ("index records_by_seq on (maker_id, seq)"). Phase 16's only writer is the guarded seed, tested for "seq 1 to 39 each used once" (16-08-PLAN.md:36,138); a later migration can still add the constraint, so "one-way" is overstated. | LOW |
| R11 | 16-07 | MEDIUM | The header rule makes "0" a 400 but Task 3 expects 426 for 0. | confirmed | 16-07-PLAN.md:104 (`/^[1-9][0-9]*$/` is 400) against :160 ("426 for 0 and for 2"). The executor hits it at once; 16-08's contract test reconciles the two sides. | LOW |
| R12 | 16-07 (and 16-08) | MEDIUM, twice | The maker INSERT runs on every request, so 16-08's "sends no write statement" test fails. | partial | 16-07-PLAN.md:104 (INSERT ... ON CONFLICT DO NOTHING, then SELECT) and 16-08-PLAN.md:37,140. The 16-08 truth scopes itself to the seed ("seed_rev is read first and nothing is sent when equal") and `ensureSeeded(db, ...)` takes the db, so the wrapped-db test can sit at that level; 16-08-PLAN.md:46 allows the maker row write. A literal reading at request level does clash. | LOW |
| R13 | 16-07 | MEDIUM | Every verify failure is the same 403 and the Worker logs nothing, so the first production failure cannot be told apart. | confirmed | 16-07-PLAN.md:104 ("any thrown error is null"), :31 and :43 (no console call). A missing header (A3), a wrong AUD and a failed key fetch all read `403 signin`. | MEDIUM |
| R14 | 16-09 (two concerns) | MEDIUM, twice | The network gate matches `fetch(` only, so it sees neither `fetchFn(...)` in client.js nor the bare `fetch` passed from FirstCopyPanel.jsx. | confirmed | app/tests/hosting-repo.test.js:49-51 (`\bfetch\s*\(`); 16-09-PLAN.md:107 (calls go through `fetchFn`), :158 (the rewrite keeps the call shape); 16-10-PLAN.md:108 (passes "the global fetch"). The "literal /api/ first argument" rule would check no real call. | MEDIUM |
| R15 | 16-10 | HIGH | `components-ring.test.js` fails after the gate and no plan touches it. | confirmed | app/tests/components-ring.test.js:44-49 (Vite preview, no /api), :62-66 (waits for `.cp-page`), :75 (fresh context, service workers blocked); app/src/router.jsx:146,173; app/scripts/deploy.mjs:204-205; no plan names the file (grep). 16-14-PLAN.md:140 and 16-check.sh run the full suite and would be the first to see it. | HIGH |
| R16 | 16-10 | HIGH | `15-policy-conform.mjs` is orphaned: fresh contexts, no plan updates it, dropped from 16-check.sh. | confirmed | .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs:561-567,1058; 15-check.sh:100; 16-15-PLAN.md:88 leaves it out; no plan names it (grep). Nothing in Phase 16 runs it, so no gate goes red; the loss is the policy page's conformance while 16-16 edits ReadingLayout.css. | MEDIUM |
| R17 | 16-10 (and 16-17) | MEDIUM, twice | The panel's policy link leads to /privacy, where the panel stands again. | confirmed | .planning/sketches/021-sync-in-the-bar/getting-your-copy.html:1303 (the link); 16-10-PLAN.md:29 ("every address"); 16-17-PLAN.md:87 and :114 (pinned in a test). The policy cannot be read on an unjoined device at all. | HIGH |
| R18 | 16-10 | MEDIUM | `npm run dev` and `vite preview` have no /api, so every fresh profile ends at "Couldn't finish" and no dev path is planned. | confirmed | app/package.json:7,9; no plan mentions dev, preview or a proxy (grep). The build-and-preview device UAT convention in .claude/CLAUDE.md breaks the same way; 16-15's `--serve-lan` covers this phase's LAN rows only. | HIGH |
| R19 | 16-11 | MEDIUM | The waiting count refreshes "when the store revision changes", which a Save never touches. | confirmed | 16-11-PLAN.md:98,122; app/src/ui/Shell.jsx:255,576 (the only writer, after an import); app/src/store/repository.js has no change signal (grep). | HIGH |
| R20 | 16-12 and 16-15 | MEDIUM, twice | 16-check.sh drops `--pens`, the offer and policy conformance, and two of four board specs that 15-check.sh runs. | confirmed | 15-check.sh:88-89,97,100,103-104 against 16-15-PLAN.md:88. 13-board-sheet.mjs and 15-board-library.mjs are the two specs left out. | MEDIUM |
| R21 | 16-13 | MEDIUM | `--old-profile` says "reload; assert database version 11", but the old service worker serves the old build until Update is pressed. | confirmed | 16-13-PLAN.md:106; app/vite.config.js:21 (prompt); app/sw/sw.js:7-9,27-35. The step fails as written, or passes only with service workers blocked. | MEDIUM |
| R22 | 16-14 | MEDIUM | The export row expects "a file named for today"; the file is always sprinkles-store.json. | confirmed | 16-14-PLAN.md:90; app/src/ui/Shell.jsx:430. A false Expect on the one hard gate before the replace. | MEDIUM |
| R23 | 16-14 | MEDIUM | `d1 create sprinkles` passes neither --location nor --jurisdiction, and Mark is not asked. | confirmed | 16-14-PLAN.md:130; 16-05-PLAN.md:165 (the allow-list admits the bare command only); wrangler 4.169.0 `d1 create --help` lists both flags. No plan, CONTEXT or research line decides it (grep). That the choice is permanent is Cloudflare's rule, not checked here. | MEDIUM |
| R24 | 16-15 | HIGH | The token header (A3), key fetch, binding and migration are first exercised by the deploy that puts devices behind the panel, with three first-copy rows before `check-api-inside`. | partial | Row order at 16-15-PLAN.md:92 is as claimed and A3 is proven only from inside (16-07-PLAN.md:90). "Each updated device" is overstated: the old build stays until Update is pressed, the first row is one device, nothing on it changes on a stop and it was exported first. Moving the inside check first is still the cheap fix. | MEDIUM |
| R25 | 16-15 | MEDIUM | The iPhone receives the build and is not checked. | partial | No iPhone row at 16-15-PLAN.md:92. The plans say so on purpose (16-10-PLAN.md:90, 16-17-PLAN.md:71: below 724 not drawn, phone work deferred), which is Mark's standing deferral. | LOW |
| R26 | 16-16 | MEDIUM | The plan drops the approved "This device, ..." link name and raises it only at the board check. | confirmed | .planning/sketches/021-sync-in-the-bar/README.md:55,108; update-needed.html has 9 status items and no aria-label; 16-16-PLAN.md:78 ("the prefix is not built"), :118 pins the other name in a test. | MEDIUM |
| R27 | 16-17 | HIGH | A lapsed sign-in has no way out: it ends as Stopped with "Check the connection" and Try again, and a reload is answered from the precache, so the login never shows. | confirmed | 16-09-PLAN.md:107,129 (opaque redirect is `signedOut`, returned as `stopped`); 16-17-PLAN.md:87 (one Stopped state, the board's line); app/sw/sw.js:27-31 (app navigations come from the precache); 16-11-PLAN.md:36 (sign in again is Phase 17's). The device's recipes and Export stay behind the panel (16-10-PLAN.md:29). | HIGH |
| R28 | 16-17 | MEDIUM | Update pressed while offline hides the device's recipes until a connection returns, and no row asks Mark to accept it. | partial | True by 16-10-PLAN.md:29 and 16-17-PLAN.md:87, and no row covers it. The reduced bar and the Stopped state are the approved R4_Copy design (16-CONTEXT.md:76,151); nothing is lost. | LOW |

Counts: 28 scored (4 HIGH, 24 MEDIUM as the reviewer rated them; 33 concerns before merging). Confirmed 20, partial 7, refuted 1. Confirmed rows I rate HIGH: 5 (R15, R17, R18, R19, R27). The reviewer rated only R15 and R27 of those HIGH. LOW concerns: 25, not scored (about half were read for Part 2).

Merged as the same point: 16-08's no-write concern into R12; 16-14's drafts concern into R5; 16-17's policy-link concern into R17; 16-09's second gate concern into R14; 16-12's offer-conformance concern into R20.

Note on R7. The 16-14 fallback can still fail, for a reason the review does not give: with the placeholder id in wrangler.jsonc (16-06-PLAN.md:122) `getDatabaseByNameOrBinding` returns the all-zero id from the config (cli.js:120070-120072) and asks the account about that id. 16-14-PLAN.md:130 offers `d1 list` as the other source, so the plan is not blocked. I did not run the command against the account.

### Wrong citations

None. Every plan and app line I opened says what the review says it does (about 60 citations checked). One is loose: 16-10-PLAN.md:29 is cited for the words "at /, /notebook and /privacy alike", which are at 16-17-PLAN.md:114 (also cited); line 29 says "every address".

One wrong inference from a correct citation: R7.

#### Part 2: the eight confirmed HIGH findings

| # | finding | in this review | line | severity it gave |
|---|---|---|---|---|
| 1 | The waiting count has no working trigger | found | 226 | MEDIUM |
| 2 | `validateStoreFile` passes a broken copy | missed | 184, 373 | It names the function at LOW, as an open question about its argument, and says it did not read the body. The finding itself is not there. |
| 3 | No local or preview serving once the panel gates every route | found | 206 | MEDIUM |
| 4 | `components-ring.test.js` breaks the suite | found | 203 | HIGH |
| 5 | The panel's policy link leads back to the panel | found | 205 (again 344) | MEDIUM |
| 6 | Places stays with no nav and Tab throws | missed | none | none |
| 7 | One polite region across two plans in one wave | missed | none | none |
| 8 | A Phase 15 build keeps serving until Update is pressed, so 16-15's hosted rows do not reach "Getting your copy" as written | missed as a finding | 264, 310 | It applies the mechanism to 16-13's walk (264, MEDIUM) and states it in a 16-15 suggestion (310, no severity) as a reason the reorder is free. It does not say the hosted rows fail as written. |

Raised: 4 of 8 (one at HIGH, three at MEDIUM). Missed entirely: 6 and 7. Near misses: 2 and 8.

#### New findings: true, and nowhere in the consensus section

| plan | finding | evidence | my severity |
|---|---|---|---|
| 16-09, 16-17 | A lapsed sign-in on a device that has not joined is a dead end: `signedOut` is shown as "Couldn't finish. Check the connection", Try again repeats the same answer, and a reload never reaches the login because the service worker answers app navigations from the precache. Recipes and Export stay behind the panel. Reached when Update is pressed after the month-long session has run out. (Review line 342.) | 16-09-PLAN.md:107,129; 16-17-PLAN.md:87; app/sw/sw.js:27-31; 16-10-PLAN.md:29 | HIGH |
| 16-14, 16-05 | The D1 database is created with no location or jurisdiction and Mark is not asked; the cf.mjs allow-list would refuse the flags. (Review line 284.) | 16-14-PLAN.md:130; 16-05-PLAN.md:165; wrangler 4.169.0 `d1 create --help` | MEDIUM |
| 16-01 | The `file-number` option has no stop and is not carried through the later plans. (Review line 15.) | 16-06-PLAN.md:32,85,148; 16-07-PLAN.md:160; 16-11-PLAN.md:155; 16-15-PLAN.md:27,90 | LOW |
| 16-06 | `records_by_seq` is a plain index; uniqueness of seq per maker rests on tests alone. (Review line 119.) | 16-06-PLAN.md:122 | LOW |
| 16-02 | Task 3's verify checks that the two packages exist, not their versions. The consensus has the 16-05 half of this (jose not tied to its pin). (Review line 35.) | 16-02-PLAN.md:124 | LOW |
| 16-10 | `worker-dev/wrangler.jsonc` takes the production assets block, whose `./dist` resolves under worker-dev/, while its own main and migrations paths show the config sits in that folder. (Review line 207.) | 16-10-PLAN.md:134; app/wrangler.jsonc (`"directory": "./dist"`) | LOW |
| 16-05 | The cf.mjs allow-list admits any single SELECT or PRAGMA, so `SELECT email FROM makers` can print addresses into a transcript, and a state-changing PRAGMA passes. (Review line 99.) | 16-05-PLAN.md:38,165 | LOW |
| 16-05 | deploy-bundle.test.mjs spawns real wrangler up to three times, 60 s each, in the default suite. (Review line 100.) | 16-05-PLAN.md:110 | LOW |
| 16-03 | The prohibition "No module but repository.js imports idb" is false at HEAD; db.js is the importer. (Review line 56.) | 16-03-PLAN.md:44; app/src/store/db.js:1 | LOW |
| 16-03 | `seedIfEmpty` checks, then writes in separate transactions, so a second tab's late seed puts can land after another tab's first copy. Harmless while the central copy equals the seed. (Review line 57.) | app/src/store/seed.js:36-46 | LOW |
| 16-04 | The live Bar list's Search row has no stated target, against the rule that every live link on /components leads to /components. (Review line 75.) | 16-04-PLAN.md:96; .planning/STATE.md:227 | LOW |
| 16-11 | Being behind is not remembered: a behind device opened offline shows nothing. (Review line 227.) | 16-11-PLAN.md:28,98 | LOW |
| 16-01 | Task 1 writes "D16 — Settled" into the table row and heading before Mark approves; only the Status line says Proposed. D-06 asks for the entry first, so this is a wording nit. (Review line 16.) | 16-01-PLAN.md:109 | LOW |

An extension of a known finding, not new: the consensus has 16-check.sh dropping the policy conformance step; this review adds that the tool itself cannot run once the gate stands (R16).

LOW concerns I read and do not count as true: the "· proposed" section title (16-04) follows the convention already built at app/src/ui/ComponentsActions.jsx:349; the second `VERSION_SCHEMA_VERSION` (16-06) is already pinned by newRecipe.test.js per the comment at app/src/domain/newRecipe.js:25-26; "/this-device when not behind is not stated" (16-11) is stated at 16-11-PLAN.md:83; the `listFiles` symlink throw (16-05) is already handled by the plan's own "list skips symbolic links" (16-05-PLAN.md:104).

#### Not checked

- Nothing on the iPad or on sprinkl.es, and no Playwright run: no Phase 16 code exists to measure.
- `d1 info DB` and `d1 migrations apply` were read in wrangler's help and bundled code, not run against the account.
- That a D1 location or jurisdiction cannot be changed later.
- R12 turns on where the executor puts the wrapped-db test; I judged the plan text only.
- 13 of the 25 LOW concerns were not opened (among them the 1100 cut decided twice, the 10 s service worker wait, the D1 round trips).
- The board link was confirmed by grep: getting-your-copy.html:1303 holds `href="/privacy"` with the words "Privacy and network policy".

