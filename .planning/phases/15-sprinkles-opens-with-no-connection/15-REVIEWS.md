---
phase: 15
reviewers: [opencode-astra, opencode-carbon]
reviewed_at: 2026-12-06T13:12:54.000Z
plans_reviewed: [15-01-PLAN.md, 15-02-PLAN.md, 15-03-PLAN.md, 15-04-PLAN.md, 15-05-PLAN.md, 15-06-PLAN.md, 15-07-PLAN.md, 15-08-PLAN.md, 15-09-PLAN.md, 15-10-PLAN.md, 15-11-PLAN.md, 15-12-PLAN.md]
models:
  opencode-astra: "openrouter/openai/gpt-6-astra#high"
  opencode-carbon: "openrouter/google/gemini-4-carbon#high"
model_sources:
  opencode-astra: "pinned"
  opencode-carbon: "pinned"
---

> Note: opencode-astra and opencode-carbon share the opencode adapter; their consensus is cross-model, not cross-tool.

# Cross-AI Plan Review — Phase 15

<!-- gsd:plan-revision-conflicts:begin -->
## Plan-Revision Conflicts
<!-- gsd:plan-revision-conflicts:end -->

## OpenCode Review (opencode-astra)

I’ll check the source and test paths behind these plans, focusing on draft preservation, worker updates, and whether the device checks prove their stated outcomes.

The draft-update plan misses a real failure case: `saveDraft()` can resolve `false` without writing, but the proposed flush registry treats every resolved promise as success. I also found test gaps where a cached page could make an expired-session or manifest check appear to pass without reaching Cloudflare.

I reproduced a blocker in the spike setup: Cloudflare redirects `/probe.html` to `/probe`, which the planned service-worker rule treats as an app route. In local WebKit, that opened the app instead of the probe. The probe needs an explicit routing exception before the device checks can run.

Source checked at commit `3c2467fc`. I ran seven relevant existing test files: **360 tests passed**. I also inspected the pinned PWA/Workbox package sources and ran isolated reproductions of the probe-routing and proposed draft-flush behavior. These findings concern the plans; Phase 15 is not implemented yet.

Plan citations below link to files under `.planning/phases/15-sprinkles-opens-with-no-connection/`.

## 15-01

**Summary:** The routing and registration architecture fits the existing application, but the verification currently overstates route coverage and failed-install guarantees.

**Strengths**
- Keeping the Worker self-contained is justified: `app/scripts/deploy.mjs:209–222` stages only its configuration and `worker/index.js`. A parity test is a reasonable way to maintain the second route matcher.
- The existing route sweep already exercises dotted identifiers and static folders (`app/worker/index.test.js:100–126`). Extending it to `/api` and `/cdn-cgi` directly addresses the current fallback behavior in `app/worker/index.js:41–48`.

**Concerns**
- **HIGH — Verification commands can hide failed tests.** [15-01-PLAN.md:201](.planning/phases/15-sprinkles-opens-with-no-connection/15-01-PLAN.md#L201) uses `tests && T0=...; S=...; ...`. The semicolon starts a new command sequence even if the tests failed; a successful build/walk can determine the final exit status. The same problem appears at line 241.
- **MEDIUM — `.shell` does not prove the requested destination worked.** The walk substitutes `x` for legacy IDs and batch IDs and checks only `.shell` ([line 147](.planning/phases/15-sprinkles-opens-with-no-connection/15-01-PLAN.md#L147)). `LegacyRecipeRedirect` renders not-found for an unknown version (`app/src/ui/NotebookRedirects.jsx:29–44`), while `/notebook/new` redirects without a creation draft (`app/src/ui/CreationRoute.jsx:35–46`). Both can leave the shell present.
- **MEDIUM — “Cache unchanged” is the wrong failed-install invariant.** [Line 39](.planning/phases/15-sprinkles-opens-with-no-connection/15-01-PLAN.md#L39) promises this, but Workbox 7.4.1 caches entries sequentially during installation: `PrecacheController.js:153–167` and `PrecacheStrategy.js:141–150`. Earlier successful writes can remain after a later entry fails.

**Suggestions**
- Use an explicit fail-fast command wrapper that checks each process’s exit status.
- Give each route valid fixtures and assert destination-specific content, final URL, and a locally modified record.
- Add a runtime failed-install case with a later asset returning login HTML or failing. Assert that the old worker and its usable resources survive, rather than requiring identical cache contents.

**Risk Assessment: MEDIUM.** The mechanism is credible; the acceptance checks need correction before they can substantiate it.

## 15-02

**Summary:** Reusing the gated deployment pipeline is well grounded, but the planned probe location is incompatible with the service-worker fallback, and the plan has an undeclared build dependency.

**Strengths**
- Staging extra files before validation and digesting preserves the existing deployment guarantee: the digest is captured at `app/scripts/deploy.mjs:260–261` and checked again immediately before upload at lines 335–343.
- Extending the outside targets uses a classifier that positively requires an Access redirect for application paths (`app/scripts/deploy-checks.mjs:91–94`).

**Concerns**
- **HIGH — `/probe.html` becomes an app route after Cloudflare’s redirect.** The probe is staged at the root ([15-02-PLAN.md:105–107](.planning/phases/15-sprinkles-opens-with-no-connection/15-02-PLAN.md#L105)). With the actual Worker/configuration, I observed:
  - `/probe.html` → `307 Location: /probe`
  - `/probe` → the probe asset when no service worker intervenes.
  
  The planned matcher accepts `/probe`, because it has neither a reserved first segment nor a file extension. In an isolated WebKit reproduction using that navigation rule, opening `/probe.html` with an active worker displayed **the app instead of the probe**. The relevant existing rules are `app/worker/index.js:17–28` and `app/wrangler.jsonc:9`.
- **HIGH — Wave 1 execution is not independent.** `depends_on` is empty, but Task 2 requires reading the actual built `sw.js` ([lines 6, 137](.planning/phases/15-sprinkles-opens-with-no-connection/15-02-PLAN.md#L137)). The current `app/vite.config.js:1–7` produces no worker; that capability comes from 15-01.
- **MEDIUM — Task 1 requires behavior deferred to Task 2.** Its tests require no `www` target for the spike, while Task 1 explicitly allows `outsideTargets` to ignore the new parameters until Task 2 ([lines 105–111](.planning/phases/15-sprinkles-opens-with-no-connection/15-02-PLAN.md#L105)).

**Suggestions**
- Stage the probe beneath an existing excluded static prefix, such as `/assets/`, and test its canonical redirected URL.
- Declare the dependency on 15-01, or split out genuinely independent deployment work.
- Implement the outside-target parameters before tests that require them.

**Risk Assessment: HIGH.** As written, the principal device-test instrument is unreachable once the worker controls the browser.

## 15-03

**Summary:** The component work follows the existing library, but the prescribed specimens cannot display the states the board check expects.

**Strengths**
- The proposed prop handling follows the existing button’s explicit tab stop, busy behavior, and exclusion of caller styling (`app/src/ui/library/Button.jsx:29–42`).
- The repeated-class box rule addresses a demonstrated cascade problem already documented and handled in `app/src/ui/library/Button.css:32–40`.

**Concerns**
- **MEDIUM — Hover, pressed, and focus specimens are all prescribed as resting buttons.** [15-03-PLAN.md:102–106](.planning/phases/15-sprinkles-opens-with-no-connection/15-03-PLAN.md#L102) forbids `[data-state]` rules and renders identical buttons in those three Stills. Existing Stills are `inert` (`app/src/ui/ComponentsActions.jsx:17–23`); existing state specimens explicitly pass `data-state` at lines 41–51. The board engine measures those cells as rendered, without activating them (`13-board-check.mjs:227–234`).
- **LOW — The prescribed specimen tag also differs from the board.** The board’s hover cell says “Hover · fine pointer only,” whereas the plan says “Hover.” The engine reads the tag as part of the specimen result (`13-board-check.mjs:222–225, 233–234`).

**Suggestions**
- Use the library’s existing forced-state specimen convention, or change the check to establish real states on live controls.
- Copy the exact board labels and explicitly account for coarse-pointer stills versus fine-pointer interaction checks.

**Risk Assessment: MEDIUM.** The component itself is straightforward, but its first acceptance task cannot pass faithfully as specified.

## 15-04

**Summary:** The setup is explicit and gives Mark control of the important choices. Its alternate outcomes need to propagate into executable downstream conditions.

**Strengths**
- The Keychain prompt pattern matches the existing helper’s documented purpose: avoid placing secrets in command-line arguments (`app/scripts/deploy-checks.mjs:235–239`).
- Walking the probe under the real Worker before handing it to Mark is valuable. It would catch the canonical-URL routing failure described above.

**Concerns**
- **MEDIUM — The allowed session-duration fallback invalidates later fixed waits.** [15-04-PLAN.md:109](.planning/phases/15-sprinkles-opens-with-no-connection/15-04-PLAN.md#L109) permits the next available duration above 15 minutes. The later run-out rows always wait 20 minutes. If Mark selects 30 minutes, those rows have not produced expiry.
- **MEDIUM — `keep-clean-pens` has no completed-gap continuation condition.** The plan sends that answer to gap planning ([line 175](.planning/phases/15-sprinkles-opens-with-no-connection/15-04-PLAN.md#L175)), but 15-07’s precondition still requires the literal answer `accept`. Finishing the gap does not satisfy that precondition.
- **LOW — The clean-pen decision should distinguish route-addressed editors.** An untouched Edit page reopens from its URL, whereas reading-mode pens depend on stored drafts. The route exists independently at `app/src/router.jsx:159–162`; the writer deliberately omits unchanged edit drafts at `app/src/ui/useKeptDraft.js:359–366`.

**Suggestions**
- Record a concrete expiry deadline from the actual configured duration and last authenticated request.
- Permit Update implementation after either `accept` or a completed, approved clean-pen gap.
- Describe the clean-pen exception by pen kind.

**Risk Assessment: MEDIUM.** The setup is workable after the probe repair, but alternate answers can otherwise stall execution or produce invalid evidence.

## 15-05

**Summary:** The evidence record is thoughtfully structured, but several observations cannot establish the authentication and storage claims attributed to them.

**Strengths**
- Explicitly recording unobserved findings is appropriate, particularly for the seven-day question ([15-05-PLAN.md:150–154](.planning/phases/15-sprinkles-opens-with-no-connection/15-05-PLAN.md#L150)).
- Recording the actual device values supports testable detection logic instead of relying solely on assumed user-agent strings.

**Concerns**
- **HIGH — A cached `/privacy` navigation cannot exercise reauthentication.** The run-out row opens `/privacy` and conditionally signs in ([line 99](.planning/phases/15-sprinkles-opens-with-no-connection/15-05-PLAN.md#L99)). The planned worker intentionally serves that navigation without contacting Access. Therefore this step usually demonstrates offline-shell behavior, not the login return path.
- **HIGH — Home Screen login may never be exercised.** The standalone row permits “Sprinkles itself” and signs in only if asked ([line 96](.planning/phases/15-sprinkles-opens-with-no-connection/15-05-PLAN.md#L96)). A carried session can bypass the precise flow decision 12 is meant to validate. The separately installed probe is explicitly a different container ([line 208](.planning/phases/15-sprinkles-opens-with-no-connection/15-05-PLAN.md#L208)).
- **MEDIUM — The manifest probe measures a cache hit.** Its `fetch('/manifest.webmanifest', {cache: 'no-store'})` is specified in [15-02-PLAN.md:178](.planning/phases/15-sprinkles-opens-with-no-connection/15-02-PLAN.md#L178). Workbox’s `PrecacheRoute.js:40–47` matches by URL, and `PrecacheStrategy.js:63–67` returns a cached response first. HTTP `cache: 'no-store'` does not bypass this service-worker behavior.

**Suggestions**
- Force expiry and then exercise a network-only navigation inside the actual Sprinkles Home Screen container.
- Distinguish “opened with an existing session” from “completed authentication inside the app.”
- Test manifest network access separately using a deliberately non-precached request, and observe the actual browser manifest-loading path.

**Risk Assessment: HIGH.** Decision 12 could otherwise be based on evidence that never exercised its principal uncertainty.

## 15-06

**Summary:** The approval and copy-recording process is clear. The `require` branch does not currently leave the phase in a consistent delivery state.

**Strengths**
- Recording approved copy in a structured block gives implementation a precise source ([15-06-PLAN.md:152](.planning/phases/15-sprinkles-opens-with-no-connection/15-06-PLAN.md#L152)).
- This preserves the distinction between accepted design and provisional advice established by `.planning/sketches/020-offline-shell/README.md:73–86`.

**Concerns**
- **HIGH — `require` leaves OFFL-03 unmet without an explicit completion block.** The plan says no advice is built for `require`, but changes OFFL-03 only for `hold` ([lines 152–160](.planning/phases/15-sprinkles-opens-with-no-connection/15-06-PLAN.md#L152)). `.planning/REQUIREMENTS.md:59` continues to require the advice.
- **MEDIUM — A skipped plan remains a formal dependency.** 15-09 is not run for `hold` or `require`, yet 15-10 declares it in `depends_on`. Prose allowing an exception does not specify how the execution tooling records that dependency as satisfied.

**Suggestions**
- Define explicit outcomes: implemented, accepted scope amendment, blocked pending design, or intentionally skipped with a recorded reason.
- Make `require` block phase acceptance until its design/implementation is completed or Mark explicitly approves revised scope.
- Specify the workflow artifact that resolves a skipped dependency.

**Risk Assessment: MEDIUM.** Copy handling is sound; conditional execution and requirement completion need tightening.

## 15-07

**Summary:** This is the highest-risk implementation plan. Its proposed flush adapter does not establish that the latest draft is durably stored before reload.

**Strengths**
- Awaiting repository writes is the correct direction: a successful `saveDraft` waits for the request and transaction completion at `app/src/store/repository.js:486–488`.
- Keeping the offer in Shell fits the persistent route layout (`app/src/router.jsx:144–175`) and existing tools container (`app/src/ui/Shell.jsx:586–602`).

**Concerns**
- **HIGH — A fulfilled promise can mean no draft was written.** `saveDraft()` returns `false` for ownership conflicts and saved-elsewhere cases (`app/src/store/repository.js:475–484`), with existing regression tests at `app/src/store/repository.test.js:893–905`. The proposed registry checks only whether promises fulfilled ([15-07-PLAN.md:126](.planning/phases/15-sprinkles-opens-with-no-connection/15-07-PLAN.md#L126)). It would authorize reload after a refused save.
- **HIGH — In-flight writes and failed retries are lost from the flush’s knowledge.** The current writer clears `pendingDraftRef` before starting its write (`app/src/ui/useKeptDraft.js:45–53`). Returning that promise does not retain it for subsequent callers. Consequently:
  - Update can see “nothing pending” while an earlier debounce write is still unresolved.
  - After a rejected flush, pressing Update again without typing can succeed without retrying the lost pending record.
  
  An isolated reproduction applying the proposed return-promise change confirmed both paths, as well as the fulfilled-`false` issue.
- **HIGH — Two snapshots are not a complete drain.** Typing can occur while the second asynchronous flush is pending. The prescribed sequence reloads when that snapshot finishes, without checking for a newer generation. Save operations also set `endedRef` while transactions are pending (`app/src/ui/CreationPage.jsx:750–777`), while the proposed flush treats an ended writer as immediately complete.
- **MEDIUM — Task 1’s walk depends on Task 2’s implementation.** It dispatches `visibilitychange` to trigger an update at [line 132](.planning/phases/15-sprinkles-opens-with-no-connection/15-07-PLAN.md#L132), but the listener is added only at line 171.

**Suggestions**
- Define a durable-write contract covering pending records, in-flight operations, refused writes, failures, and the latest generation.
- Retain retryable state until a write succeeds; interpret `false` as a refusal.
- Await relevant save/delete operations and drain edits accepted during the flush before reload.
- Add deferred-promise tests for each race above, including retry without further typing.
- Implement the update trigger before the tracer that relies on it.

**Risk Assessment: HIGH.** The current specification permits exactly the data loss OFFL-02 and D-05 are intended to prevent.

## 15-08

**Summary:** The storage-status implementation is small and appropriately isolated. Two details could make its displayed answer less accurate than the approved contract.

**Strengths**
- `ResultLine` already provides the required titled advice block and omits empty content (`app/src/ui/library/ResultLine.jsx:12–19`).
- `Heading` already forwards refs and IDs while forcing `tabIndex={-1}` (`app/src/ui/library/Heading.jsx:22–28`), so section arrival requires no new control primitive.

**Concerns**
- **MEDIUM — Missing `persist()` incorrectly discards a readable answer.** [15-08-PLAN.md:107](.planning/phases/15-sprinkles-opens-with-no-connection/15-08-PLAN.md#L107) returns `no-answer` before reading `persisted()` if either method is absent. The approved state definition bases “No answer” on missing/failing `persisted()`, not missing request capability (`.planning/sketches/020-offline-shell/README.md:64–69`).
- **MEDIUM — `LIFTED_BY_GRANT` generalizes one observation to every Safari tab.** [Line 113](.planning/phases/15-sprinkles-opens-with-no-connection/15-08-PLAN.md#L113) allows a global constant to change the claim for all devices. One device retaining data after a week does not establish that persistence exempts every Safari version from eviction.
- **LOW — Arrival behavior is specified only on mount.** The existing page also focuses only on mount (`app/src/ui/PrivacyPage.jsx:14–17`). Hash changes while the route remains mounted need an explicit policy if they should move focus.

**Suggestions**
- Read `persisted()` first; request persistence only when necessary and supported.
- Keep the conservative Safari wording unless evidence supports the scope of the broader claim.
- Test same-route hash navigation if it is intended to behave like a fresh arrival.

**Risk Assessment: MEDIUM.** The implementation is manageable, but the status line must report what is known accurately.

## 15-09

**Summary:** The advice is narrowly integrated and has good copy provenance. The plan needs to handle unavailable controls and approved wording that differs from the original board.

**Strengths**
- Home already uses the library `TextLink` in its footer (`app/src/ui/RecipeList.jsx:65–68`), making this a small extension.
- Keeping application tests independent of planning files avoids an archive-time dependency. The explicit record-to-literal check is specified at [15-09-PLAN.md:138–141](.planning/phases/15-sprinkles-opens-with-no-connection/15-09-PLAN.md#L138).

**Concerns**
- **MEDIUM — Narrow iPad windows receive steps they cannot follow.** Advice selection is device-based, so an iPad in Split View receives Export/Import instructions. Those controls are explicitly absent below 724 (`app/src/styles/shell.css:1281–1286`). The approved instructions tell the maker to tap them in the bar (`.planning/sketches/020-offline-shell/README.md:81–83`).
- **MEDIUM — Approved copy changes can fail conformance against the old board.** The plan copies Mark’s amended words but compares the resulting advice directly with the original snapshot ([15-09-PLAN.md:105–107](.planning/phases/15-sprinkles-opens-with-no-connection/15-09-PLAN.md#L105)). Existing conformance code compares exact text (`14-policy-conform.mjs:178–180`).

**Suggestions**
- Obtain wording that tells a narrow-window iPad user how to expose Export/Import, and test that case.
- Apply explicit, approved board-word substitutions or update the acceptance snapshot. The existing conformance workflow already documents controlled substitutions at `14-policy-conform.mjs:9–13`.

**Risk Assessment: MEDIUM.** The main integration is straightforward; these gaps affect usability and acceptance rather than storage integrity.

## 15-10

**Summary:** A consolidated check command is useful, but the device procedure and completion rules currently allow claims stronger than the evidence.

**Strengths**
- The predecessor script checks both process exit status and failure output (`13-check.sh:35–56`). Reusing that behavior is a solid foundation.
- Testing the second tab explicitly targets a meaningful update-lifecycle hazard ([15-10-PLAN.md:143](.planning/phases/15-sprinkles-opens-with-no-connection/15-10-PLAN.md#L143)).

**Concerns**
- **HIGH — The run-out/new-build sequence never proves that build B reached `waiting`.** [Line 139](.planning/phases/15-sprinkles-opens-with-no-connection/15-10-PLAN.md#L139) deploys B, waits for expiry, closes tabs, and expects B on reopening. The first spike build has no event-driven update checks. If B was never installed before expiry, closing tabs cannot activate it; the old worker can continue serving the app while Access rejects its update request.
- **HIGH — Failed device evidence does not block the “safe” conclusion.** The plan says to record a failed row and draft a bug ([line 145](.planning/phases/15-sprinkles-opens-with-no-connection/15-10-PLAN.md#L145)), but its final instructions still say main is safe ([line 205](.planning/phases/15-sprinkles-opens-with-no-connection/15-10-PLAN.md#L205)). Recording readings is not equivalent to passing success criterion 2.
- **MEDIUM — The private-window test does not exercise an installed worker during login.** A fresh private context has no existing registration. [Line 114](.planning/phases/15-sprinkles-opens-with-no-connection/15-10-PLAN.md#L114) therefore repeats first-visit authentication, not reauthentication under an installed worker.
- **MEDIUM — “Both engines/every route” exceeds the specified checks.** The offline and pen walks are WebKit-only, and device rows cover a subset of destinations. `.planning/REQUIREMENTS.md:57` still requires every route on all three devices.

**Suggestions**
- Separate two scenarios: B installed and waiting before expiry; B unavailable because expiry prevents installation.
- Record active/waiting build identities before each lifecycle assertion.
- Make required failed checks block acceptance until fixed or explicitly waived by Mark.
- Test reauthentication in a context that already has an active worker, and report engine/device coverage precisely.

**Risk Assessment: HIGH.** This plan is the acceptance gate, and its current procedure can misclassify both expected behavior and actual failures.

## 15-11

**Summary:** Teardown ownership is clear, but its precondition is too weak to establish that the spike has finished its job.

**Strengths**
- Removing the temporary deployment parameters while preserving the worker checks keeps the production pipeline focused ([15-11-PLAN.md:85–91](.planning/phases/15-sprinkles-opens-with-no-connection/15-11-PLAN.md#L85)).
- Querying authoritative nameservers is appropriate. The project has already documented why local resolver state can mislead (`14.1-dashboard-readings.md:7–24`).

**Concerns**
- **HIGH — Failed spike readings satisfy the teardown precondition.** [15-11-PLAN.md:66–78](.planning/phases/15-sprinkles-opens-with-no-connection/15-11-PLAN.md#L66) requires that readings be quoted, not that the required checks passed or failures were explicitly dispositioned. The plan can remove the test environment while the core update defect is still awaiting triage.
- **MEDIUM — A local HTTPS answer after authoritative removal is not necessarily a leftover Cloudflare resource.** [Line 121](.planning/phases/15-sprinkles-opens-with-no-connection/15-11-PLAN.md#L121) requires immediate connection failure and attributes an answer to a piece Mark left behind. Cached positive DNS can still route the request to Cloudflare after the authoritative record disappears.

**Suggestions**
- Require successful spike acceptance or an explicit teardown decision from Mark after reviewing unresolved failures.
- Treat authoritative DNS removal, Cloudflare resource removal, and local cache expiry as distinct observations.
- Preserve a commit reference and commands sufficient to reproduce the spike later.

**Risk Assessment: HIGH until the precondition is strengthened.** The deletion work itself is routine; premature teardown could remove the only tested environment for an unresolved failure.

## 15-12

**Summary:** Real reloads across all six pen variants are necessary evidence. The creation fixture is incorrect, and the synthetic build transition covers less than a normal code deployment.

**Strengths**
- The draft kinds and amendment openers correspond to distinct restore behavior in `app/src/ui/useKeptDraft.js:306–327, 366–393`.
- Mutating staged output before digesting is compatible with the existing deployment sequence: build at `app/scripts/deploy.mjs:225–239`, validation at lines 241–258, digest at lines 260–261.

**Concerns**
- **HIGH — The fresh-context creation case cannot open `/notebook/new` directly.** [15-12-PLAN.md:98–100](.planning/phases/15-sprinkles-opens-with-no-connection/15-12-PLAN.md#L98) does that, but `CreationRoute` redirects to Notebook when no creation draft exists (`app/src/ui/CreationRoute.jsx:35–46`). The actual entry path first writes a draft through Notebook’s Start action (`app/src/ui/NotebookPlace.jsx:126–147`).
- **MEDIUM — Build B preserves all executable assets.** The stamp changes HTML and its worker revision while leaving every other file unchanged ([line 126](.planning/phases/15-sprinkles-opens-with-no-connection/15-12-PLAN.md#L126)). This proves activation/reload and draft restoration, but does not exercise changed hashed JS/CSS, removal of old assets, or a failed new asset fetch.
- **MEDIUM — “Within 100 ms” needs measurement.** Separate Playwright fill/click operations can exceed that interval. Without recording timing, the debounce can expire before the click and mask a broken flush.

**Suggestions**
- Start creation through Notebook’s real New recipe → Start flow.
- Keep the stamped-build test, and add one transition between genuine builds with different asset hashes.
- Measure input-to-click time and use deferred-write tests to prove that an unresolved write actually blocks reload.
- Include the refusal/retry/in-flight cases identified in 15-07 in the release evidence.

**Risk Assessment: MEDIUM.** The test strategy is valuable after fixture correction, but it must not be treated as comprehensive proof of the flush contract.

## Overall assessment

**Coverage: all 12 plans reviewed. Recommendation: revise before execution. Overall risk: HIGH.**

The principal issues are concrete:

1. **Draft durability:** a fulfilled `false`, an already-running write, or a failed write followed by retry can authorize reload without preserving the latest draft.
2. **Spike reachability:** Cloudflare’s `/probe.html` canonicalization sends the planned probe into the app fallback.
3. **Authentication evidence:** cached navigations and cached manifest responses can bypass the network behavior the spike intends to measure.
4. **Acceptance rules:** failed or merely recorded device checks can still lead to “safe to deploy” and teardown.
5. **Execution mechanics:** undeclared dependencies, impossible specimen states, and shell commands that mask test failures will obstruct or weaken the planned verification.

The existing foundation is useful: repository transactions, route sweeps, deployment staging, library primitives, and restore paths are all present and relevant. The corrections should concentrate on the boundaries between those mechanisms.

**Verification limits:** the 360 passing tests cover the existing implementation. The probe-routing reproduction succeeded in local WebKit; the default Playwright Chromium executable was unavailable, so that reproduction was not confirmed in Chromium. No real Access session or physical device was exercised.

**Acceptance question:** What evidence must be present before a failed or unobserved required device check can become an explicitly accepted exception rather than an implicit pass?


---

## OpenCode Review (opencode-carbon)

## 15-01

### Summary
Plan `15-01` introduces the `vite-plugin-pwa@2.0.0` `injectManifest` build pipeline, a hand-written Workbox service worker (`app/sw/sw.js` + `app/sw/routes.js`), Worker route/cache hardening (`app/worker/index.js`), a framework-free registration store (`app/src/offline/newBuild.js`) wired from `app/src/main.jsx`, and an end-to-end Playwright offline walk (`15-offline-walk.mjs`). Its architectural boundaries are unusually clean and well-aligned with the repository's existing static-analysis gates, with a few medium/low edge cases around `globPatterns`/`precacheGuard` coupling, `304`/`307` cache headers, engine coverage vs. the roadmap, and a raw-text regex ratchet on `app/src/main.jsx`.

### Strengths
- **Eliminates test-alias complexity by isolating `virtual:pwa-register` to `app/src/main.jsx`**: Passing vanilla `registerSW` into a zero-import `app/src/offline/newBuild.js` avoids modifying `app/vitest.config.js:6-10` or adding mock stubs (`15-PATTERNS.md:17-19`), because no Vitest suite dynamically imports `app/src/main.jsx` (the style contract suites only read it via `readFileSync`).
- **Keeps Workbox network calls outside `app/src/`**: Placing the service worker in `app/sw/` preserves `app/tests/hosting-repo.test.js:85-86,114-117`, which scans `sourceFiles(path.join(APP, 'src'))` for `fetch(` and would otherwise fail on Workbox's runtime code.
- **Preserves single-file Worker staging with a mechanical parity sweep**: `app/scripts/deploy.mjs:211-214` stages only `app/wrangler.jsonc` and `app/worker/index.js` from git. Keeping `app/worker/index.js:15-29` self-contained (`namesFile`) and enforcing equivalence with `app/sw/routes.js` (`isAppRoute`) across all 17 routes in `app/src/router.jsx:144-178` and `app/public` (`app/worker/index.test.js:100-127`) prevents route-fallback drift without breaking deploy staging.
- **`precacheGuard` keys on `request.url` rather than `response.url`**: Correctly accounts for Cloudflare static assets' `307` redirect from `/index.html` to `/` while blocking both cross-origin redirects and any same-origin `200 text/html` login response lacking `id="root"`.

### Concerns
- **[MEDIUM] `globPatterns` (`**/*.{js,css,html,woff2}`) + `precacheGuard` will brick SW installation if any second `.html` file ever enters `dist` during `vite build` (`15-01-PLAN.md` Task 1 & Task 2)**: `VitePWA`'s `globPatterns` matches all `**/*.html`, whereas `precacheGuard` classifies `wantsPage` by `new URL(request.url).pathname.endsWith('/index.html')` and throws `'precache: wrong kind of file'` whenever `wantsPage !== isPage` (`content-type` starting `text/html`). Today only `index.html` is emitted during `vite build` (`probe.html` in `15-02` is staged *after* `vite build`), so install succeeds — but any future `.html` file in `app/public/` would enter `self.__WB_MANIFEST` and cause `precacheGuard` to abort every service worker install. Also, `pathname.endsWith('/index.html')` would match `/sub/index.html`, whereas `createHandlerBoundToURL('/index.html')` only looks up root `/index.html`.
- **[MEDIUM] Roadmap promises WebKit and Chromium in `15-01`, but `15-offline-walk.mjs` runs WebKit only (`.planning/ROADMAP.md:250` vs `15-01-PLAN.md` Task 1)**: `.planning/ROADMAP.md:250` states *"walked with no connection in WebKit and Chromium"*, while `15-01-PLAN.md` Task 1 only runs Playwright WebKit (`app/package.json:23` has `playwright-core: "1.63.0"`, which requires `{ channel: 'chrome' }` or `/Applications/Google Chrome.app/...` to launch Chromium, as in `.planning/canvas-generators/empty-probe.mjs:9`).
- **[MEDIUM] Worker cache-header replacement on `/index.html` `307` redirects and `304` revalidations (`app/worker/index.js:31-51`, `15-01-PLAN.md` Task 3)**: Replacing `withNoTransform` (`app/worker/index.js:31-37`) with a function checking `text/html`, `/sw.js`, and `/manifest.webmanifest` misses `/index.html` when `ASSETS.fetch` returns a `307` redirect without `content-type: text/html` (the exact URL Workbox fetches during precache install: `/index.html?__WB_REVISION__=...`). Also verify `new Response(response.body, response)` on `304 Not Modified` responses from `ASSETS.fetch` (when the browser revalidates `/sw.js` with `If-None-Match` and `response.body` is `null`).
- **[LOW] Raw-text `app-boot` count ratchet in `app/src/styles/binder.test.js:518-521`**: `binder.test.js:519` asserts `(mainJsxSource.match(/app-boot/g) || []).length === 4` **without stripping comments**. Task 1 places `startNewBuildWatch(registerSW)` right after `root.render(<p className="app-boot">...` (`app/src/main.jsx:22`) with a comment; if that comment mentions `app-boot`, `binder.test.js` will fail.
- **[LOW] Vanilla `registerSW` `updateSW(reloadPage)` argument contract (`15-01-PLAN.md` Task 1)**: In `vite-plugin-pwa@2.0.0`'s `dist/client/build/register.js`, the returned `updateSW(reloadPage = true)` function only attaches the `controlling` listener that invokes `onNeedReload` when `reloadPage` is truthy (`true` or omitted). Passing `false` suppresses `onNeedReload`! Document this contract in `app/src/offline/newBuild.js` so `15-07` calls `updateSW(true)` / `updateSW()`.

### Suggestions
- Narrow `injectManifest.globPatterns` in `app/vite.config.js` to `['index.html', 'assets/**/*.{js,css}', 'fonts/**/*.woff2']` and tighten `wantsPage` in `app/sw/routes.js` to `new URL(request.url).pathname === '/index.html'`.
- In `app/worker/index.js`, also match `pathname === '/index.html'` alongside `/sw.js` and `/manifest.webmanifest` for `Cache-Control: no-cache`, and add a `304` `ASSETS` test case for `/sw.js` in `app/worker/index.test.js`.
- Either run `15-offline-walk.mjs` in both WebKit and Chrome (`chromium.launch({ channel: 'chrome' })`) or update `.planning/ROADMAP.md:250` to say WebKit.
- Keep comments in `app/src/main.jsx` free of the literal substring `app-boot` (`binder.test.js:519`).

### Risk Assessment
**MEDIUM** — Core service worker precaching and route-matching design is sound and well-tested, but any mismatch in `precacheGuard` or cache headers on `sw.js`/`index.html` carries high blast radius once deployed; routing the first deploy to the spike host (`15-04`/`15-05`) properly mitigates this.

---

## 15-02

### Summary
Plan `15-02` extends `app/scripts/deploy.mjs` and `app/scripts/deploy-checks.mjs` with a `site` seam and `requireWorker` dist check, adds `app/wrangler.spike.jsonc` and `app/scripts/deploy-spike.mjs` targeting `try.sprinkl.es` (`sprinkles-spike`), and creates `app/spike/probe.html` staged exclusively into spike deploys. While reusing `runDeploy` preserves every security gate from Phase 14, `15-02` has an unstated Wave 1 dependency on `15-01` for reading a built `sw.js` and leaves hardcoded `'sprinkles'` error hints and unguarded `git show` reads in `app/scripts/deploy.mjs`.

### Concerns
- **[HIGH] Hardcoded production Worker name `'sprinkles'` and production `--placeholder` hint in `app/scripts/deploy.mjs:314-317,326,386,396` (`15-02-PLAN.md` Task 1)**: `deploy.mjs:314-317` fails `alternates` with `'the Worker sprinkles could not be listed; if this is the first deploy, run npm --prefix app run deploy -- --placeholder first'`, and lines `326`, `386`, and `396` log `'Check Workers & Pages > sprinkles > Settings > Domains & Routes'`. If `sprinkles-spike` fails `alternates` or `versions` during `deploy-spike.mjs`, the script instructs Mark to inspect the **production** Worker `sprinkles` or run a **production** `--placeholder` deploy!
- **[MEDIUM] Wave 1 parallel execution conflict with `15-01`: `$S/dist-02/sw.js` does not exist when `15-02` runs independently (`15-02-PLAN.md` frontmatter & Task 2)**: `15-02` declares `wave: 1`, `depends_on: []` alongside `15-01`. At current `HEAD` (`app/vite.config.js:5-7`), `npm --prefix app run build` emits **no `sw.js`** because `vite-plugin-pwa` is added by `15-01`. Consequently: (a) `15-02` Task 2's `<read_first>` instruction (*"read the scratch build's sw.js from Task 1 ($S/dist-02/sw.js): read how the precache list names its entries"*) will fail in an isolated Wave 1 worktree, and (b) if `15-02` merges to `main` before `15-01`, `requireWorker: !placeholder` breaks deploys until `15-01` lands.
- **[MEDIUM] Unguarded `git show` on `extraDist` and wrong filename in `STAGE FAIL` log (`app/scripts/deploy.mjs:211-222`, `15-02-PLAN.md` Task 1)**: In `app/scripts/deploy.mjs:218`, `STAGE FAIL` logs ``STAGE FAIL app/${file}`` where `file` is `'wrangler.jsonc'` (the destination name) rather than `site.configFile` (`'wrangler.spike.jsonc'`). More importantly, Task 1 specifies reading `extraDist` via `git show ${commit}:${from}` and writing it to `dist/${to}` without specifying a `shown.status !== 0` check — an unchecked failure would silently write an empty `probe.html` and pass `scanDist`.
- **[LOW] `scanDist` asset precache check vs multiple `/assets/*.js` chunks (`app/scripts/deploy-checks.mjs:183`, `15-02-PLAN.md` Task 2)**: With `vite-plugin-pwa`, Vite emits both the entry script and a dynamic `assets/workbox-window.*.js` chunk (and potentially `<link rel="modulepreload">`). Ensure `scanDist` checks every `/assets/` URL referenced in `index.html` (stripping the leading `/` when matching Workbox's `"url":"assets/..."` entries) rather than assuming a single `<script>` match.
- **[LOW] `probe.html` `Register worker` async completion race (`15-02-PLAN.md` Task 3)**: `navigator.serviceWorker.register('/sw.js', { scope: '/' })` resolves as soon as registration starts, while the worker is still `installing`. In `15-05` Row 9, Mark taps `Register worker` then `Check for update` and `Copy results` on the Home Screen probe; awaiting `navigator.serviceWorker.ready` (with a timeout) inside `Register worker` ensures `active` state is captured reliably, and appending `Ping` results to a `pings: []` array (like `visibilitychange`) avoids overwriting earlier `Ping` readings if Mark copies once at the end of a multi-step check.

### Strengths
- **Full gate preservation via `runDeploy` (`app/scripts/deploy.mjs:108-122`)**: Running `deploy-spike.mjs` through `runDeploy` preserves Keychain-only secret handling (`app/scripts/deploy.mjs:195-199,283-294`), `holdsSecret` (`line 290`), `stageDigest` `RECHECK` (`lines 261,342`), and `classifyOutside` (`app/scripts/deploy-checks.mjs:60-119`) without touching `app/wrangler.jsonc` (`app/tests/hosting-repo.test.js:25-45`).
- **Out-of-tree staging of `probe.html`**: Keeping `app/spike/probe.html` out of `app/public/` ensures production `vite build` never ships the diagnostic page while still subjecting it to `scanDist` and `stageDigest` on spike deploys.
- **Accurate certificate/DNS handling for `www: false`**: Properly omits `www.try.sprinkl.es` (`app/scripts/deploy-checks.mjs:150-151`), which sits outside Cloudflare Universal SSL's one-level `*.sprinkl.es` wildcard certificate.

### Suggestions
- Move `15-02` to `depends_on: ["15-01"]` (or explicitly specify Workbox's manifest entry format `{url:"index.html",revision:"..."}` / `{url:"assets/...",revision:null}` in Task 2 so `15-02` does not rely on `$S/dist-02/sw.js` existing in Wave 1).
- Parameterize `'sprinkles'` in `app/scripts/deploy.mjs:316,326,386,396` with `site.workerName`, log `spec` in `STAGE FAIL`, and fail `STAGE` if `git show ${commit}:${from}` exits non-zero for any `extraDist` entry.
- In `app/spike/probe.html`, record `pings` as an appended array of `{ time, ...result }` entries and `await navigator.serviceWorker.ready` in `Register worker`.

### Risk Assessment
**MEDIUM** — Production deploy script modifications (`app/scripts/deploy.mjs` and `deploy-checks.mjs`) sit on a security-critical path; fixing the Wave 1 `sw.js` dependency, `extraDist` status check, and Worker-name diagnostic messages keeps production deploys rock-solid.

---

## 15-03

### Summary
Plan `15-03` implements Round 3's component-library amendments (`D-15`): `BarButton.jsx`/`BarButton.css` (decision 41) with `/components` specimens and `13-board-check.mjs` verification, `.sc-advice` spacing in `ReadingLayout.css` (decision 42), and hover/pressed surfaces on `.shell__tools > .shell__place` in `shell.css` (decision 15). **However, source verification uncovered three guaranteed test/board failures in `15-03` as written** — omitting `[data-state]` selectors in `BarButton.css`, passing `"Hover"` instead of `"Hover · fine pointer only"` on cell `#1`, and adding a 6th `@media` block to `shell.css` without updating two existing `@media` ratchets in `shell.test.js`.

### Strengths
- **Strict adherence to `COMP-01` and `D-19` control invariants**: `BarButton.jsx` mirrors `app/src/ui/library/Button.jsx:31-43` and `BarStatusItem.jsx:26-41` — stripping `className`, `style`, and `disabled`, placing literal `tabIndex={0}` after `{...rest}`, dropping `onClick` when `busy`, throwing on unknown `icon`, and registering `'ui/library/BarButton.jsx'` in `SHARED_CONTROL_FILES` (`app/src/ui/tabindex-scan.test.js:37-43`).
- **Box-size hold against `app.css`'s unscoped `button:hover`**: `.sc-barbtn.sc-barbtn` restates `border-width: 0; padding: var(--gap-s) var(--gap-m)` at specificity `(0, 2, 0)` outside any media query, outranking `app/src/styles/app.css:83-87` (`button:hover` at `(0, 1, 1)`) on iPad Safari taps and integrating cleanly with `app/src/ui/library/button-box-hold.test.js:119-187`.
- **Clean token-only `ReadingLayout.css` extension**: Appending decision 42's `.sc-advice` sibling rules to `app/src/ui/library/ReadingLayout.css:25-33` satisfies every rule in `app/src/ui/library/library-source.test.js:68-118`.

### Concerns
- **[HIGH] Forbidding `[data-state]` rules in `BarButton.css` WILL FAIL `13-board-check.mjs` on `/components` (`15-03-PLAN.md` context & Task 1 vs `app/src/ui/library/Button.css:52,61`, `BarStatusItem.css:39,51`, `ComponentsActions.jsx:44-52`, `13-board-check.mjs:433-466`)**:
  - `15-03-PLAN.md` context says *"The board's `[data-state]` rules are drawing aids and are not ported"* and Task 1 says *"no `[data-state]` rule"* and renders all stills with plain `<BarButton icon="update">Update</BarButton>`.
  - In reality, **every** library stylesheet ports `[data-state="hover"]` and `[data-state="pressed"]` (`Button.css:52,61,86,96,130,135`, `BarStatusItem.css:39,51`), `library-source.test.js:262` explicitly permits `.sc-x[data-state="hover"]` outside `@media (hover: hover)`, `base.css` styles `.sc-ring[data-state="focus"]`, and `ComponentsActions.jsx:44-52` passes `data-state="hover"`, `data-state="pressed"`, and `data-state="focus"` on stills `1`, `2`, `3`!
  - Because `13-board-check.mjs:374,433-466` measures stills inside `<div class="cp-stage" inert>` in `stillContext` (`hasTouch: true`, no pointer hover/down) against `.planning/sketches/018-control-library/round-3-amendment.html:1244-1245` (from `.planning/canvas-generators/p15.py:53-54`), omitting `[data-state="hover"]` and `[data-state="pressed"]` in `BarButton.css` (and omitting `data-state` props on stills `1`, `2`, `3` in `ComponentsActions.jsx`) causes cells `#1` (`Hover`), `#2` (`Pressed`), and `#3` (`Focus`) on `/components` to render at rest, failing `BOARD PASS` AND `app/tests/components-ring.test.js:134,209`!
- **[HIGH] Cell `#1` tag mismatch (`"Hover"` vs `"Hover · fine pointer only"`) WILL ALSO FAIL `13-board-check.mjs` (`15-03-PLAN.md` Task 1 vs `.planning/sketches/018-control-library/round-3-amendment.html:1291` & `p15.py:264` & `13-board-check.mjs:454-456`)**:
  - Task 1 lists the five `Still` tags as `(Rest, Hover, Pressed, Focus, Busy)`.
  - On `round-3-amendment.html:1291` (`p15.py:264`), cell `#1`'s `.lb-tag` is **`"Hover · fine pointer only"`**, NOT `"Hover"`. `13-board-check.mjs:454-456` requires exact string equality (`if (board.tag !== page.tag) lines.push('FAIL ...')`), so `tag="Hover"` fails immediately.
- **[HIGH] Adding `@media (hover: hover)` to `app/src/styles/shell.css` breaks two existing ratchets in `app/src/styles/shell.test.js:91-96` and `142-144` (`15-03-PLAN.md` Task 3)**:
  - `shell.test.js:91-96` asserts the exact set of `@media` conditions in `shell.css` equals `[FLYOUT_MEDIA, PHONE_MEDIA, PLACES_COLUMN_MEDIA, PLACES_PHONE_MEDIA, COARSE_MEDIA]`.
  - `shell.test.js:143` asserts `expect(shellCssSource.match(/@media/g)).toHaveLength(5);`.
  - Adding `@media (hover: hover)` in Task 3 breaks both existing tests unless Task 3 updates those two assertions (and adds a guard, parallel to `shell.test.js:101-112`, pinning that `(hover: hover)` holds only `.shell__tools > .shell__place:hover`). Also note a minor comment inaccuracy in Task 3: `.shell__tools > .shell__place:hover` is two classes plus one pseudo-class `(0, 3, 0)`, not "three classes deep".
- **[MEDIUM] Pressed/busy specificity in `BarButton.css` (`round-3-amendment.html:1245`, `p15.py:54`)**:
  - Task 1 prose says *"and the pressed rule over `:active` and `[aria-busy="true"]`"*. It must explicitly repeat `.sc-barbtn.sc-barbtn:active, .sc-barbtn.sc-barbtn[data-state="pressed"], .sc-barbtn.sc-barbtn[aria-busy="true"]` (specificity `(0, 3, 0)`, matching `p15.py:54`), so busy and pressed outrank `@media (hover: hover) { .sc-barbtn:hover }` `(0, 2, 0)` regardless of rule order (`13-board-check.mjs` live entry `barbtn-busy` asserts `hover: 4` keeps the busy surface under pointer hover!).
- **[LOW] Task 1 `<verify>` omits `--selftest` on `13-board-check.mjs` and omits `ComponentsPage.test.jsx` / `components-ring.test.js`**:
  - Running `13-board-check.mjs ... --selftest --complete`, `src/ui/ComponentsPage.test.jsx`, and `tests/components-ring.test.js` in `15-03` catches any `/components` specimen, Tab-stop, or box-stability regression in Wave 1 instead of waiting until Wave 6 (`15-10`).

### Suggestions
- Port `BARBTN_CSS` from `.planning/canvas-generators/p15.py:48-55` **verbatim** (including `.sc-barbtn[data-state="hover"]` and `.sc-barbtn.sc-barbtn:active, .sc-barbtn.sc-barbtn[data-state="pressed"], .sc-barbtn.sc-barbtn[aria-busy="true"]`), and pass `data-state="hover"`, `data-state="pressed"`, and `data-state="focus"` on stills `1`, `2`, `3` in `app/src/ui/ComponentsActions.jsx` (`15-PATTERNS.md:60` already got this right; `15-03-PLAN.md` contradicted it).
- Set cell `#1`'s `Still` `tag` in `ComponentsActions.jsx` to `"Hover · fine pointer only"` to match `round-3-amendment.html:1291`.
- Explicitly instruct Task 3 to update `shell.test.js:91-96` and `shell.test.js:143` (from `5` to `6` `@media` blocks, adding `HOVER_MEDIA = '(hover: hover)'` with a selector-scoping assertion) and update the stale `@media` count comment at `app/src/styles/shell.css:1002`.
- Add `--selftest` to `15-03` Task 1's `13-board-check.mjs` command and include `src/ui/ComponentsPage.test.jsx` in Task 2's Vitest run.

### Risk Assessment
**HIGH** (until the three test/board contradictions above are corrected; **LOW** once fixed) — As written, Task 1 and Task 3 will fail `13-board-check.mjs`, `components-ring.test.js`, and `shell.test.js`, blocking Wave 1 execution.

---

## 15-04

### Summary
Plan `15-04` walks the staged spike site and `/probe.html` locally in Playwright WebKit (`15-probe-walk.mjs`), initializes `15-SPIKE.md` and `15-device-checks.md`, gates dashboard setup on three upfront `decide` rows (`decide-p15-spike-token`, `decide-p15-mac-browser`, `decide-p15-clean-pen`), and guides Mark through creating `sprinkles-spike`, its scoped token, its 15-minute Access application, and the first spike deploy. The sequencing and security isolation are strong, with minor operational gaps around Keychain `-U` idempotency, Mark's List ID naming rules, and git `origin/main` push ordering when `widen` is chosen.

### Strengths
- **Full local rehearsal (`15-probe-walk.mjs`) before Mark touches Cloudflare**: Copies the build + `probe.html` with `wrangler.spike.jsonc` under `wrangler dev` (stripping `CLOUDFLARE_*`) and exercises every probe button both connected and disconnected, following the repo's verify-before-handover discipline.
- **Zero-secret handling and production isolation (`D-02`, `D-03`)**: Keeps token input strictly inside `security add-generic-password ... -w`'s interactive prompt, scrubs account IDs to `<account>`, reads `sprinkl.es`'s Access application back in Row 5 step 6 to verify production was untouched, and prunes the unchosen branch of Row 4 before writing to Mark's List so step count stays `<= 10`.

### Concerns
- **[MEDIUM] Missing `-U` flag on `security add-generic-password` in Row 4 step 7 (`15-04-PLAN.md` Task 1 vs `app/scripts/deploy-checks.mjs:238-240`)**: Row 4 step 7 runs `security add-generic-password -a "$USER" -s sprinkles-spike-cloudflare-api-token -w` without `-U`. As `app/scripts/deploy-checks.mjs:235-239` (`setupHint`) notes, omitting `-U` makes macOS `security` fail if Mark retries after a paste mistake or leftover item.
- **[MEDIUM] Git `origin/main` gate trap when Mark chooses `widen` (`15-04-PLAN.md` Task 3 vs `app/scripts/deploy.mjs:141-144,164-174`)**: In Task 3, if Mark answers `widen`, the executor updates `SPIKE_SITE.keychainToken` in `app/scripts/deploy-spike.mjs`, commits, and pauses for Mark to run Row 6 (`node app/scripts/deploy-spike.mjs` in the main checkout). Because `deploy-spike.mjs` runs `runDeploy` with all production gates, `runDeploy` (`app/scripts/deploy.mjs:164-174`) fetches `origin/main` and fails `GATE FAIL origin: local main does not equal origin/main` unless that commit is merged into `main` **and pushed to `origin/main`** before Row 6 is handed to Mark!
- **[LOW] Row IDs include `-p15-` despite `CLAUDE.md:156` (`15-04-PLAN.md` Task 1 vs `CLAUDE.md:155-157`)**: `CLAUDE.md:155-157` states *"The doc id starts with the kind word ... Put the phase in the `phase` field, not in the id"* (which Phase 14.1 followed in `.planning/phases/14.1-move-to-sprinkl-es/14.1-device-checks.md:7-160`, e.g., `todo-sprinkl-es-deploy-token`). All 29 rows across `15-04`, `15-05`, `15-10`, and `15-11` embed `-p15-` in their IDs (matching `15-CONTEXT.md`'s `decide-p15-below-724-offer-and-advice`). Worth consciously acknowledging so the convention is consistent.
- **[LOW] First-deploy edge-certificate / trigger propagation vs negative DNS TTL on Row 6 (`15-04-PLAN.md` Task 1 Row 6 vs `app/scripts/deploy.mjs:347-382`)**: `runDeploy` probes `https://try.sprinkl.es/` immediately (~1 s) after `wrangler deploy` attaches the custom domain. If Cloudflare's edge certificate for the brand-new hostname takes a few seconds to issue, step 3 can fail with a TLS error (distinct from `ENOTFOUND` in step 4, which requires a 30-minute wait for the 1800 s SOA negative TTL recorded in `14.1-dashboard-readings.md:101`).

### Suggestions
- Add `-U` to `security add-generic-password -U -a "$USER" -s sprinkles-spike-cloudflare-api-token -w` in Row 4 step 7.
- In Task 3, state explicitly that any commit touching `app/scripts/deploy-spike.mjs` (for `widen`) must be on `main` and pushed to `origin/main` before the orchestrator posts Row 6 (`run-p15-spike-deploy`).
- In Row 6 step 4, distinguish `ENOTFOUND` (wait 30 minutes + flush DNS) from a transient TLS handshake error during initial edge-cert issuance (retry step 3 after 1–2 minutes without needing a 30-minute wait).

### Risk Assessment
**LOW** — Operates entirely on the isolated spike Worker and Access application (`try.sprinkl.es`) with read-back verification that `sprinkl.es` is unchanged.

---

## 15-05

### Summary
Plan `15-05` executes the multi-device spike on `try.sprinkl.es` across Mac, iPad (Safari tab and Home Screen Web App), and optionally iPhone (respecting Mark's 2026-11-27 phone deferral), plus session run-out and per-application session revocation, then synthesizes `15-SPIKE.md` Findings/D-04 and drafts Decision 12 (`decide-p15-home-screen-advice`) and manifest/icon (`decide-p15-manifest-and-icon`) rows. The plan handles revocation safety and evidence discipline very well, but has an important Safari storage-partitioning nuance in the Home Screen probe steps and a paste-ordering subtlety in the session run-out row.

### Strengths
- **Prevents accidental production sign-out on revocation (`T-15-15`)**: Row 13 (`check-p15-spike-revoke`) places an unnumbered warning before step 1 against `Users > Revoke` (which revokes across all applications, `15-RESEARCH.md` Pitfall 10), scopes revocation to `Access > Applications > Sprinkles spike > Revoke existing tokens`, and verifies `https://sprinkl.es/` still opens signed in.
- **Evidence-only discipline (`D-01`, `D-04`)**: Explicitly marks unobserved items (such as the 7-day Safari eviction window or deferred iPhone runs) as `"not observed"` rather than extrapolating, and bundles the carried-forward site-data-clearing warning sentence onto Row 14 for explicit approval by Mark.

### Concerns
- **[MEDIUM] Home Screen `probe.html` runs in an isolated WebKit storage partition separate from the `Sprinkles` Home Screen app (`15-05-PLAN.md` Task 1 Row 9 & Row 11)**:
  - In Row 9 (`check-p15-spike-ipad-home-screen`), Mark adds `https://try.sprinkl.es/` to the Home Screen, tests login/return, and then opens `https://try.sprinkl.es/probe.html` in Safari and adds *that* as a **second** Home Screen app.
  - Because `probe.html` (`15-02` Task 3) has no `<link rel="manifest">`, iPadOS creates a second standalone Web App container with its own isolated cookie jar, Cache Storage, and Service Worker registration. Furthermore, because `app/sw/sw.js` (`15-01`) intentionally omits `clientsClaim()`, tapping `Register worker` inside the probe Home Screen app leaves `navigator.serviceWorker.controller === false` on that load, and if `Check for update` or `Copy results` is tapped before precache installation finishes, `active` may still be `null` (`installing`). `15-05`'s Flagged Assumptions notes the separate container, but Row 9's instructions don't tell Mark to wait a second or tap `Read again` after `Register worker` if `active` is still installing.
- **[MEDIUM] Row 12 (`check-p15-spike-run-out`) cookie re-issuance overwrites expired state once `/privacy` is opened (`15-05-PLAN.md` Task 1 Row 12)**:
  - In Row 12, after waiting 20 minutes, Mark taps `Ping` and `Check for update` and pastes; **then** opens `try.sprinkl.es/privacy` in a new Safari tab (which follows the Access redirect and, if the 24h team-domain session is valid, silently refreshes the `CF_Authorization` cookie for all Safari tabs on `try.sprinkl.es`!), and **then** turns on Airplane Mode and taps `Ping` and pastes again.
  - Make sure Row 12's numbered steps explicitly keep the **first** `Copy results` paste *before* opening `try.sprinkl.es/privacy` in a new tab — if Mark waits to paste once at the end and `probe.html` overwrote `ping` or Mark re-ran `Read again`, the expired-session reading is gone. (Having `probe.html` append to a `pings` array in `15-02` makes this foolproof.)
- **[LOW] `15-row-check.mjs` doesn't exist yet in `15-05` (`15-05` vs `15-06` Task 1)**: `15-05` appends 9 complex rows (Rows 7–15) to `15-device-checks.md`, several of which (Rows 7, 9, 12) sit right at the 9–10 step ceiling (`CLAUDE.md:138`), while `15-row-check.mjs` isn't created until `15-06` Task 1! If Row 7 or Row 9 accidentally hits 11 numbered steps in `15-05`, `15-05` commits cleanly and `15-06` Task 1 fails later.

### Suggestions
- Move `15-row-check.mjs` creation up to `15-04` Task 1 (when `15-device-checks.md` is created) or include a step-count / option-ID check in `15-05` Task 1 & Task 3 `<verify>`.
- In Row 9 / Row 11, instruct Mark after tapping `Register worker` to wait ~2 seconds and tap `Read again` before `Ask to keep storage` / `Check for update` so the newly registered worker is `activated`.
- Ensure Row 12's two `Copy results` pastes are distinct numbered steps, one immediately before opening `/privacy` in a new tab and one after the Airplane Mode `Ping`.

### Risk Assessment
**MEDIUM** — High-uncertainty external interactions (iPadOS standalone WebKit + Cloudflare Access OTP + cookie partitioning) are the exact reason this plan exists; isolating them on `try.sprinkl.es` keeps risk to production near zero.

---

## 15-06

### Summary
Plan `15-06` validates `15-device-checks.md` via `15-row-check.mjs`, presents Decision 12 (`decide-p15-home-screen-advice`) and manifest/icon (`decide-p15-manifest-and-icon`) to Mark, records the verbatim answers and structured `### Words that ship` JSON in `15-SPIKE.md`, updates `.planning/ROADMAP.md` row 12, and conditionally updates `.planning/REQUIREMENTS.md` (`OFFL-03`) or `app/vite.config.js` if Mark chooses `hold` or `change-words`. It cleanly bridges spike discovery to deterministic UI implementation, with two small parsing/punctuation details to tighten so downstream `15-09` doesn't trip.

### Strengths
- **Machine-checked `### Words that ship` JSON contract**: Writing a single fenced `json` block with `ipad` and `iphone` keys (`title`, `sentence`, `steps`, `closing`, `clearing`) gives `15-09` an unambiguous copy spec after Mark's edits (`D-14`).
- **Verified exact targets in `.planning/ROADMAP.md:101` and `.planning/REQUIREMENTS.md:59`**: Confirmed against source that `.planning/ROADMAP.md:101` matches `^| 12 | A Home Screen install on the iPad and iPhone: advised or required | OPEN` and `.planning/REQUIREMENTS.md:59` holds `OFFL-03`, and Task 3 enforces a single-line diff on `ROADMAP.md`.

### Concerns
- **[MEDIUM] Trailing period ambiguity on `steps[].lead` (`"Export."` vs `"Export"`) will break `15-09` board conformance if stripped (`15-06-PLAN.md` Task 3 vs `.planning/canvas-generators/p15.py:149-151` & `app/src/ui/library/Steps.jsx:29-39`)**:
  - `15-06` Task 3 says: `steps (a list of { "lead", "text" }, the lead without its bold marks)`.
  - On the approved board (`p15.py:149-151`, `policy-storage-and-advice.html`) and in `app/src/ui/PrivacyPage.jsx:71,76,81`, `Step`'s `lead` prop **includes the trailing period** (`"Export."`, `"Add to Home Screen."`, `"Import."`), because `app/src/ui/library/Steps.jsx:34` renders `<span className="sc-step__lead">{lead}</span>{' '}` with no added punctuation! Meanwhile, `15-09` Task 2 prose says *"led by Export, Add to Home Screen and Import"* (without periods). If `15-06` Task 3 writes `"lead": "Export"` without the period, `15-09` Task 1's `15-policy-conform.mjs` will fail text comparison against `policy-storage-and-advice.html`!
- **[MEDIUM] Markdown slicing fragility between `15-06` Task 3 and `15-09` Task 2 (`15-06-PLAN.md` Task 3 vs `15-09-PLAN.md` Task 2)**:
  - `15-09` Task 2 extracts the JSON block using `pick(md, '### Words that ship', '\n## ')`, which throws `TypeError: Cannot read properties of undefined (reading 'split')` if `### Words that ship` is ever at the end of `15-SPIKE.md` without a following `## ` heading (`## Teardown` must remain after it).
- **[LOW] Over-broad 32-hex regex in `15-row-check.mjs` (`15-06-PLAN.md` Task 1)**:
  - Task 1 instructs `15-row-check.mjs` to refuse *"a 32-character hex run (an account id)"*. An unanchored `/[0-9a-f]{32}/i` matches inside any 40-char git commit SHA or 64-char SHA-256 hash mentioned in a row's `source:` field; it should use word boundaries `/\b[0-9a-f]{32}\b/i`.

### Suggestions
- Explicitly specify in `15-06` Task 3 that each `steps` entry's `"lead"` **retains its trailing period** (e.g., `"Export."`, `"Add to Home Screen."`, `"Import."`), matching `app/src/ui/PrivacyPage.jsx:71-81` and `p15.py:149-151`.
- Wrap the JSON block in `15-SPIKE.md` with `<!-- words-that-ship:start -->` and `<!-- words-that-ship:end -->` comments (mirroring `// words-that-ship:start` in `PrivacyPage.test.jsx`) so `15-06` and `15-09` slice on explicit markers rather than `\n## `.
- Use `/\b[0-9a-f]{32}\b/i` in `15-row-check.mjs` for Cloudflare account IDs.

### Risk Assessment
**LOW** — Documentation, row-linting, and decision-recording plan with minimal code surface; clarifying `"lead"` punctuation prevents a downstream conformance mismatch in `15-09`.

---

## 15-07

### Summary
Plan `15-07` implements the new-build offer (`OFFL-02`, `D-05`–`D-08`, `D-16`): `takeNewBuild` and event-only update checks (`visibilitychange`, `online`) in `app/src/offline/newBuild.js`, a module-level kept-draft flush registry (`flushAllKeptDrafts`) in `app/src/ui/useKeptDraft.js`, `useNewBuild.js`, `BarButton` + polite announcement in `app/src/ui/Shell.jsx`, multi-tab/close-all Playwright walks (`15-offline-walk.mjs --update`), and dual-engine visual/Tab/print conformance (`15-offer-conform.mjs`). **Tracing `app/src/ui/useKeptDraft.js:45-54` uncovered a real data-loss race condition when a write is already in flight at the moment `Update` is pressed**, plus strict source-scan ratchets in `app/src/ui/RecipePage.shell.test.js` that an implementer must respect.

### Strengths
- **Prevents cross-tab surprise reloads (`Pitfall 1`, `D-05`)**: Always supplying `onNeedReload` in `newBuild.js` ensures `controlling` in a second Sprinkles tab sets `controlledByNew: true` without reloading under the maker, turning that tab's own `Update` press into a direct `flush -> reload` (`15-offline-walk.mjs --update` verifies both tabs).
- **Explicit `!below724` JSX gating (`D-16`)**: Avoids the CSS trap in `app/src/styles/shell.css:1285` (`.shell__tools > .shell__place { display: none }`), which would not hide `.sc-barbtn`, and fits seamlessly into `app/src/ui/Shell.jsx:347-350`'s flyout focus trap (`headRef.current.querySelectorAll('a[href], button')`).
- **Event-only update checks with swallowed rejections**: Calling `registration.update().catch(() => {})` only on `visibilitychange` (`visible`) and `online` honors `REQUIREMENTS.md:105` (no timed polling), `PrivacyPage.jsx:42`, and `Pitfall 7` (expired Access session rejects `update()` cleanly).

### Concerns
- **[HIGH] In-flight IndexedDB write race in `flushPendingDraft()` can still lose typing or ignore a failing write on `reload()` (`app/src/ui/useKeptDraft.js:45-54` vs `15-07-PLAN.md` Task 1)**:
  - Look at `app/src/ui/useKeptDraft.js:45-54`:
    ```js
    const record = pendingDraftRef.current;
    if (!record) return;
    pendingDraftRef.current = null;
    draftStoredRef.current = true;
    Promise.resolve().then(() => repository.saveDraft(record)).catch(() => {});
    ```
  - Plan `15-07` Task 1 states: *"flushPendingDraft returns its write: the saveDraft promise ... or an already resolved promise when there is nothing to write or the draft has ended."*
  - **Race**: Suppose the 250 ms debounce timer (or `visibilitychange` -> `hidden` at `useKeptDraft.js:423`) fires **5 ms before** the maker presses `Update` (or before `onNeedReload`'s second `flushAllKeptDrafts()`). That earlier call already set `pendingDraftRef.current = null` and kicked off `repository.saveDraft(record)` asynchronously (which is still uncommitted in IndexedDB!). When `flushAllKeptDrafts()` calls `flushPendingDraft()` 5 ms later, `pendingDraftRef.current` is `null`, so `flushPendingDraft()` immediately returns `Promise.resolve()`, `flushAllKeptDrafts()` resolves `true` **before the in-flight `saveDraft` transaction commits (or even if it rejects!)**, and `window.location.reload()` aborts the uncommitted write!
- **[MEDIUM] Strict source-text ratchets in `app/src/ui/RecipePage.shell.test.js:250-281,584-626` on `app/src/ui/useKeptDraft.js` (`15-07-PLAN.md` Task 1)**:
  - `RecipePage.shell.test.js` scans `useKeptDraft.js` as text and enforces:
    1. `['repository.saveDraft(record)', 1]`, `['setTimeout(flushPendingDraft, 250)', 1]`, and `["window.addEventListener('pagehide', flushPendingDraft)", 1]` (`lines 265, 274, 280`) — exact occurrence count `1` each!
    2. `writerDeclaresNoEffect` (`lines 584-590`) — zero `useEffect(` between `export function useDraftWriter(` and the next `export function ` (so `export async function flushAllKeptDrafts` or `export function useKeptDraft` must not put `useEffect` inside `useDraftWriter`, which `15-07` rightly avoids by registering in `useKeptDraft`'s `pagehide` `useEffect`).
    3. `hasCancellationFlag` (`lines 608-625`) — runs `/\bcancell?ed\b/.test(source)` on **unstripped** `useKeptDraft.js` (including comments!), so even writing the word `cancelled` or `canceled` in a new comment inside `useKeptDraft.js` will break the test suite!
- **[MEDIUM] Conditional mounting of the polite live region (`!below724`) can suppress VoiceOver/screen-reader announcements on resize (`15-07-PLAN.md` Task 1 vs `app/src/styles/app.css:42-49`)**:
  - Task 1 renders the `<p className="visually-hidden" role="status" aria-live="polite">` *"only when `!below724`"*. In WebKit/VoiceOver, inserting a new `[aria-live="polite"]` element that *already* contains text (`"Update ready."`) when widening across `724px` (e.g., iPad Split View widened while an update is waiting) is not reliably announced; ARIA live regions announce **text mutations inside an already-mounted region**. Also remember `app/src/ui/Shell.test.jsx:258` asserts `tabindex="-1"` appears **only once** in `Shell` markup (on the hidden file input), so the polite `<p>` must carry no `tabIndex`.
- **[LOW] `15-offer-conform.mjs` Chromium launch with `playwright-core` (`15-07-PLAN.md` Task 3 vs `app/package.json:23`)**:
  - `14-policy-conform.mjs:64` (cited as the template) imports only `{ webkit }`. Because the repo uses `playwright-core` (`app/package.json:23`) without bundled Chromium binaries, `15-offer-conform.mjs` must launch Chromium via `chromium.launch({ channel: 'chrome' })` (or `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`), as `.planning/canvas-generators/empty-probe.mjs:9` does.
- **[LOW] Re-entrant `takeNewBuild` guard in `app/src/offline/newBuild.js`**:
  - Add a module-level `inFlight` lock inside `takeNewBuild` (reset by `stop()` and on non-reload completion) so two synchronous invocations before React commits `busy = true` cannot send duplicate `SKIP_WAITING` messages or race `timeoutMs` timers.

### Suggestions
- Track `inFlightWriteRef = useRef(Promise.resolve())` inside `useDraftWriter` (`app/src/ui/useKeptDraft.js`): chain each `saveDraft(record)` onto `inFlightWriteRef.current.catch(() => {}).then(() => repository.saveDraft(record))`, attach a detached `.catch(() => {})` branch so fire-and-forget callers never trigger unhandled rejections, store the raw promise on `inFlightWriteRef.current`, and have `flushPendingDraft()` return `inFlightWriteRef.current` even when `pendingDraftRef.current === null`! Add a unit test in `useKeptDraft.flush.test.jsx` where the 250 ms timer fires *before* `flushAllKeptDrafts()` while `saveDraft` is still pending (and another where that in-flight `saveDraft` rejects).
- Mount `<p className="visually-hidden" role="status" aria-live="polite">{!below724 && offered ? 'Update ready.' : ''}</p>` unconditionally in `Shell.jsx` (with no `tabIndex`), gating only its text content on `!below724 && offered` (which still satisfies Task 3's *"empty or absent polite region"* check below 724!).
- Add `src/ui/RecipePage.shell.test.js` to Task 1/Task 2's `<verify>` command in `15-07`.

### Risk Assessment
**MEDIUM** — The kept-draft flush is the heart of `OFFL-02` / Criterion 2; closing the `inFlightWriteRef` race when a debounce write is already in flight makes data preservation airtight.

---

## 15-08

### Summary
Plan `15-08` adds silent storage-persistence requests on boot (`app/src/offline/persistence.js` called from `app/src/main.jsx`), pure Safari/iOS device detection (`app/src/offline/safariTab.js`), the four-state `"Kept on this device?"` `ResultLine` block and `#what-stays` section-heading arrival on `app/src/ui/PrivacyPage.jsx`, and dual-engine conformance (`15-policy-conform.mjs`). **Tracing the layout and DOM geometry of `/privacy` at `1366 x 1024` revealed a guaranteed failure in `#what-stays` arrival scrolling (`PASS arrival under the bar`) if implemented with `.focus()` alone as written.**

### Strengths
- **Device-based iPad vs iPhone classification (`app/src/offline/safariTab.js`)**: Distinguishing iPad (`iPad` UA or `MacIntel` + `maxTouchPoints > 1`) from iPhone (`iPhone` UA) via pure passed-in readings avoids misclassifying an iPad in narrow Split View as an iPhone (`D-16`), and exercises real device strings captured in `15-05`.
- **Conservative state precedence (`T-15-23`)**: Re-reading `persisted()` after `persist()` works around WebKit Bug 271401, while keeping `'awaiting'` omitted from markup (which also preserves existing 13-paragraph tests in `app/src/ui/PrivacyPage.test.jsx:69-71` when `askToKeepStorage` has not resolved) and overriding `persisted()` with `'safari'` in Safari tabs unless empirically disproven.

### Concerns
- **[HIGH] `heading.focus()` alone WILL NOT scroll `#what-stays` under the sticky bar at `1366 x 1024` — guaranteed `FAIL` on `PASS arrival under the bar` (`15-08-PLAN.md` Task 1 vs `app/src/ui/PrivacyPage.jsx:19-46`, `app/src/main.jsx:32-53`, `app/src/styles/shell.css:70`)**:
  - Look at `15-08` Task 1: *"On mount, focus the 'What stays' heading when `useLocation().hash` is `#what-stays`, else the Page title as now ... Then open `/privacy#what-stays` and require the active element to be the 'What stays on this device' heading, **its top at or just below the bar's bottom** ... `PASS arrival under the bar`"*.
  - Trace what actually happens in the browser at `1366 x 1024`:
    1. On cold load at `/privacy#what-stays`, `app/src/main.jsx:22-53` renders `<p class="app-boot">` first while awaiting `seedIfEmpty` + `readSeedTables` from IndexedDB. When the document finishes loading, `#what-stays` is **not in the DOM yet**, so the browser's native `#hash` scroll does nothing; on client-side `<TextLink to="/privacy#what-stays">` (`15-09`), React Router (`createBrowserRouter` in `app/src/router.jsx:144` with no `<ScrollRestoration />`) does **not** scroll `#hash` anchors either.
    2. On `/privacy` (`app/src/ui/PrivacyPage.jsx:19-46`), `What stays on this device` is only the **third** section heading, sitting at **`y ≈ 570px`** — **already completely inside the `1024px`-tall viewport!**
    3. Per HTML/CSSOM View spec (in both WebKit and Chromium), `element.focus()` **does NOT scroll at all** when `element` is already inside the viewport (`window.scrollY` stays `0`, leaving the heading at `y ≈ 570px` instead of `57px` under the bar!). Even if the element were below the fold, `focus()` scrolls to center/nearest, not `block: 'start'`.
    4. Only calling `whatStaysRef.current.scrollIntoView({ block: 'start' })` (which honors `html { scroll-padding-top: var(--app-size-header-h) }` in `app/src/styles/shell.css:70`!) together with `whatStaysRef.current.focus({ preventScroll: true })` places the heading directly under the `57px` sticky bar!
- **[MEDIUM] Same-page hash navigation (`/privacy` -> `/privacy#what-stays`) ignored if arrival effect has `[]` dependencies (`app/src/ui/PrivacyPage.jsx:15-17`, `15-08-PLAN.md` Task 1)**:
  - `PrivacyPage.jsx:15-17` currently uses `useEffect(() => { titleRef.current?.focus(); }, []);`. If Task 1 keeps `[]` dependencies, navigating to `/privacy#what-stays` when already on `/privacy` (e.g., Back/Forward) will neither focus nor scroll `#what-stays`. Keying the effect on `[hash]` (`const { hash } = useLocation()`) handles both initial arrival and hash transitions.
- **[MEDIUM] `isSafariTab` / `isIosSafariTab` false-positives on iOS in-app `WKWebView`s and other iOS browsers (`15-08-PLAN.md` Task 1 & Task 2)**:
  - On iOS/iPadOS, *every* browser and in-app webview (`GSA` Google app, `OPiOS` Opera, `DuckDuckGo`, Mail/Slack `WKWebView`s) has `navigator.vendor === 'Apple Computer, Inc.'`. Excluding only `CriOS|FxiOS|EdgiOS` without also requiring `/Version\/[\d.]+.*\bSafari\//` (which real Mobile Safari carries and `WKWebView` wrappers omit) and excluding `OPiOS|GSA` can misclassify non-Safari iOS views as Safari tabs.
- **[LOW] Async `askToKeepStorage()` race in `15-policy-conform.mjs` ready barrier + Chromium launch (`15-08-PLAN.md` Task 1)**:
  - `14-policy-conform.mjs:220-235` waits only for `.sc-read && !document.querySelector('.app-boot')`. When `15-policy-conform.mjs` tests the 4 storage states (other than `'awaiting'`), its barrier should also wait for `.sc-advice` so an async `storage.persisted()` mock cannot resolve one frame after measurement. Also use `chromium.launch({ channel: 'chrome' })` (`app/package.json:23`) and avoid mentioning `app-boot` in comments added to `app/src/main.jsx` (`app/src/styles/binder.test.js:519`).

### Suggestions
- In `app/src/ui/PrivacyPage.jsx`, when `hash === '#what-stays'`, call `whatStaysRef.current?.scrollIntoView({ block: 'start' })` followed by `whatStaysRef.current?.focus({ preventScroll: true })` (guarded by `typeof whatStaysRef.current?.scrollIntoView === 'function'` for jsdom, where `Element.prototype.scrollIntoView` is undefined!), with `[hash]` in the `useEffect` dependency array.
- In `app/src/offline/safariTab.js`, require `/\bSafari\//` (and `/Version\//` on iOS/macOS Safari) while excluding `/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Chromium|Chrome\//`.
- In `15-policy-conform.mjs`, wait for `.sc-advice` in the barrier for the four resolved storage-line runs and launch Chromium with `{ channel: 'chrome' }`.

### Risk Assessment
**MEDIUM** — Straightforward, store-free logic, but without `scrollIntoView({ block: 'start' })` (+ a jsdom guard), Task 1's `PASS arrival under the bar` conformance check will fail immediately at `1366 x 1024`.

---

## 15-09

### Summary
Plan `15-09` conditionally ships the Home Screen advice (`OFFL-03` second half, `D-11`, `D-12`, `D-16`) when Decision 12 is `advise`: adding the `"Add Sprinkles to Home Screen"` `TextLink` to `p.home__foot` in `app/src/ui/RecipeList.jsx`, updating `.home__foot` in `app/src/styles/home.css` (and its ratchet in `home.test.js`), rendering the iPad (3-step) or iPhone (1-step) advice plus optional `clearing` paragraph on `app/src/ui/PrivacyPage.jsx`, and extending `15-policy-conform.mjs`. It thoughtfully avoids coupling `npm test` to `.planning/` files, but needs care around index-based board comparison in `15-policy-conform.mjs` when `clearing` is present and around step-lead trailing periods.

### Strengths
- **Decouples `app/` unit tests from `.planning/` paths while keeping automated copy parity**: Embedding `const WORDS = ...` between `// words-that-ship:start` and `// words-that-ship:end` in `app/src/ui/PrivacyPage.test.jsx` and verifying byte-for-byte JSON equality with `15-SPIKE.md` in Task 2's `<verify>` ensures `npm --prefix app test` (which `deploy.mjs:202` runs on every future deploy!) never breaks after `.planning/phases/15-.../` is archived at milestone close.
- **Updates existing style/markup ratchets cleanly**: Explicitly updates `app/src/styles/home.test.js:260` (`.home__foot` declarations) and `app/src/ui/RecipeList.test.jsx:1045` (1 link by default, 2 links under iOS Safari tab UA).

### Concerns
- **[HIGH] Extra `clearing` `<Body>` paragraph shifts element count, indices, and `box.y` of all 5 trailing policy sections in `15-policy-conform.mjs` (`15-09-PLAN.md` Task 1 vs `.planning/phases/14-the-hosted-address-behind-the-login/14-policy-conform.mjs:111,169-192`)**:
  - `14-policy-conform.mjs:111,169-192` (`MEASURE_POLICY` + `comparePolicy`) walks every `.sc-*` element in `.sc-read` and compares `board[i]` vs `app[i]` **by index `i`**, including `box.y` relative to `.sc-read`!
  - Because `policy-storage-and-advice.html` (`p15.py:177`) was snapshotted **without** the newly proposed `clearing` paragraph (`"If you clear Sprinkles' website data..."`), when `clearing` is non-null:
    1. `app` has one more `p.sc-body` than `board`, failing `board.length !== app.length`;
    2. Every subsequent element (`Where it is kept` through `Changes`) shifts by index `+1` AND shifts downward in `box.y` by ~`57px`, failing `comparePolicy` on **every element in the bottom half of `/privacy`** unless `15-policy-conform.mjs` injects the `clearing` `<p class="sc-body">` into the board's DOM before measuring (just as `14-policy-conform.mjs:73-80` injects D-22/D-24 text before measuring) or explicitly offsets/splices it!
- **[MEDIUM] Step `lead` trailing periods (`"Export."`, `"Add to Home Screen."`, `"Import."`) in `15-09` Task 2 vs `policy-storage-and-advice.html` (`p15.py:149-151`, `app/src/ui/library/Steps.jsx:34`)**:
  - `15-09` Task 2 `<behavior>` writes *"a Steps list of three led by Export, Add to Home Screen and Import"* (omitting the periods). As verified in `app/src/ui/library/Steps.jsx:34` and `p15.py:149-151`, the board's `<span class="sc-step__lead">` elements hold `"Export."`, `"Add to Home Screen."`, and `"Import."` (with periods). Ensure Task 2's assertions match the period-terminated leads from `15-SPIKE.md`.
- **[LOW] `"sprinkl.es"` occurrence count ratchet in `app/src/ui/PrivacyPage.test.jsx:94`**:
  - `PrivacyPage.test.jsx:94` asserts `expect(text(page).split('sprinkl.es').length - 1).toBe(2)` (enforcing Phase 14 D-07 / ROADMAP decision 13 that only the removal step names `sprinkl.es`). Under an iOS Safari tab UA, that assertion must still hold — so if Mark edits the `clearing` or advice words in `15-06`, ensure `PrivacyPage.test.jsx` runs its full assertion set under both default and iOS Safari tab UAs (or updates line 94 only if Mark explicitly chose to name `sprinkl.es`).

### Suggestions
- In `15-policy-conform.mjs`, when `clearing` is non-null in the built page, insert `<p class="sc-body">${clearing}</p>` right after the advice's closing `<p class="sc-body">` in the loaded board page before running `MEASURE_POLICY` (logging a `NOTE` line just like `13-board-check.mjs:413` and `14-policy-conform.mjs:73-80` do), so full-page `box.y` and element-index conformance still hold across all 8 sections of `/privacy`.
- Include the trailing periods (`"Export."`, `"Add to Home Screen."`, `"Import."`) in `15-09` Task 2's `<behavior>` description.

### Risk Assessment
**LOW** — Pure UI rendering of approved copy and a library `TextLink`, gated cleanly on Decision 12 (`15-06`).

---

## 15-10

### Summary
Plan `15-10` assembles the single-command phase gate (`15-check.sh`), authors the end-of-phase production device rows (`Rows 16–24`), and runs the final two spike deployments and iPad checks (`Rows 25–28`) on `try.sprinkl.es` — proving both session-expired waiting worker behavior and live pen retention across `Update` (`--next-build`) on real iPad hardware *before* spike teardown (`15-11`). The strategy of proving Criterion 2 on the spike host before teardown is excellent; a few gaps in `15-check.sh`'s board coverage and Row 26/Row 22's iPad steps should be tightened.

### Strengths
- **Hardware proof of Success Criterion 2 before teardown (`Row 27` + `Row 28`)**: Solves the chicken-and-egg problem that production `sprinkl.es` cannot show `Update` on its *first* Phase 15 deploy by running two consecutive Phase 15 builds on `try.sprinkl.es` (`deploy-spike.mjs` then `deploy-spike.mjs --next-build`) with an active pen inside the debounce window and a second open tab.
- **Anticipates the 15-minute spike Access session timeout in `Row 28` step 5**: Opening `/probe.html` in a throwaway tab and closing it refreshes the spike Access cookie right before triggering `visibilitychange` in step 6, preventing a false negative where `registration.update()` fails due to an expired 15-minute cookie.

### Concerns
- **[HIGH] `15-check.sh` omits `13-board-pieces.mjs`, `13-board-sheet.mjs`, and `--selftest` when invoking `13-board-check.mjs` (`15-10-PLAN.md` Task 1 vs `.planning/phases/13-the-component-library/13-check.sh:78-85`)**:
  - `15-10` Task 1 runs `13-board-check.mjs` with only `13-board-actions.mjs` and `15-board-library.mjs` and `--complete` (no `13-board-pieces.mjs`, no `13-board-sheet.mjs`, and no `--selftest`).
  - Yet `15-03` Task 2 modified `app/src/ui/library/ReadingLayout.css`, whose specimens live in **`13-board-pieces.mjs`** (`page-pieces.html`), and omitting `--selftest` skips `13-board-check.mjs:708-767`'s live CSSOM `:hover`/`:active`/`:focus` rule-deletion self-test on `barbtn`!
- **[MEDIUM] `Row 26` (`check-p15-spike-new-build`) misses `"reload once"` on step 1 and an explicit `visibilitychange` trigger on step 4 (`15-10-PLAN.md` Task 3)**:
  - In Row 26 step 1, if `try.sprinkl.es`'s worker was cleared or re-installed after `15-05` Row 13 (`Revoke existing tokens`), opening `https://try.sprinkl.es/` without reloading once leaves `navigator.serviceWorker.controller === null` (`Pitfall 8`).
  - In step 4 (*"After 20 minutes, go back to the tab and open the policy page from Places"*), if Safari stayed in the foreground on the iPad, tapping `Places` -> `/privacy` is a client-side React Router navigation and fires neither a browser navigation SW check nor `visibilitychange` — so `registration.update()` is never even attempted against the expired session! Switching away from Safari and back in step 4 guarantees `visibilitychange` triggers `registration.update()`.
- **[LOW] `Row 22` (`check-p15-ipad-tab-order`) never actually Tabs onto `BarButton` on the iPad (`15-10-PLAN.md` Task 2)**:
  - Right after `run-p15-production-deploy` (`Row 16`), no newer build is waiting on `sprinkl.es`, so `Update` (`BarButton`) is not in the DOM during Row 22 (`Expect: ... with Update between Sprinkles and Search only when it shows`). Adding a 1-line Tab check onto `Update` in Row 28 step 6 (on the spike host when `Update` *is* visible!) or onto `[data-live="barbtn"]` on `/components` in Row 22 ensures `BarButton` is genuinely Tab-walked on real iPadOS WebKit (`sketch 020` / `p15.py:249`).

### Suggestions
- In `15-check.sh`, run `13-board-check.mjs` with all four specs (`13-board-actions.mjs`, `13-board-pieces.mjs`, `13-board-sheet.mjs`, `15-board-library.mjs`) and `--selftest --complete`, matching `13-check.sh:78-85`.
- Add `"reload once"` to Row 26 step 1, and in Row 26 step 4 have Mark switch to another app and back to Safari before opening `/privacy` from Places so `visibilitychange` triggers `registration.update()` behind the expired session.
- Add a Tab-focus check on `Update` in Row 28 step 6 (or on `/components` in Row 22) so `BarButton` is Tab-verified on the iPad before phase close.

### Risk Assessment
**LOW** — Verification and UAT orchestration plan; strengthening `15-check.sh` and Row 26/Row 28 steps closes all remaining coverage gaps.

---

## 15-11

### Summary
Plan `15-11` tears down both the repository spike code (`deploy-spike.mjs`, `deploy-spike.test.mjs`, `wrangler.spike.jsonc`, `app/spike/`, and the spike-only parameters on `runDeploy` and `outsideTargets`) and the Cloudflare/device spike resources (`try.sprinkl.es` custom domain, `sprinkles-spike` Worker, `Sprinkles spike` Access app, spike token/Keychain item, and Home Screen icons), proving removal via authoritative nameserver `dig` and `curl` checks while confirming `sprinkl.es` still answers behind its login. It is clean and thorough, with one important Safari data-loss hazard to warn Mark against during device cleanup and one broken planning script handle.

### Strengths
- **Clean surgical revert keeping only production Phase 15 checks**: Restores `app/scripts/deploy.mjs` and `app/scripts/deploy-checks.mjs` to fixed production constants while retaining `requireWorker: !placeholder` and `/sw.js` + `/manifest.webmanifest` in `outsideTargets`, verified by `git ls-files`, `grep -c 'site\.'`, Vitest, and `15-check.sh`.
- **Direct authoritative nameserver verification (`dig +norecurse ... @<ns>`)**: Avoids local DNS cache false-positives and checks for residual DNS records (such as `_cf-custom-hostname` ownership TXT records discovered during Phase 14.1 in `.planning/phases/14.1-move-to-sprinkl-es/14.1-dashboard-readings.md:327`).

### Concerns
- **[HIGH] Safari Website Data registrable-domain trap during device cleanup (`15-11-PLAN.md` Task 1 Row 29 step 6 vs `.planning/phases/14.1-move-to-sprinkl-es/14.1-dashboard-readings.md:333`)**:
  - Row 29 step 6 asks Mark to delete the Home Screen apps for `Sprinkles spike` and the probe. While it does not ask him to clear Safari Website Data, Mark cleaned up retired hosts in Safari Website Data in Phase 14.1 (`14.1-dashboard-readings.md:333-335`).
  - As `14.1-dashboard-readings.md:333` proved empirically (*"Safari groups site data by registrable domain, so removing 'marklummus.com' also cleared any site data Safari held for the portfolio at www.marklummus.com"*), Safari on Mac, iPad, and iPhone groups `try.sprinkl.es` under **`sprinkl.es`**! If Mark tries to tidy up `try.sprinkl.es` in Safari's `Website Data` settings, **deleting `sprinkl.es` will wipe his real `sprinkl.es` recipes and batches!**
- **[MEDIUM] Leaving `15-probe-walk.mjs` crashing on `ENOENT` after deleting `app/wrangler.spike.jsonc` and `app/spike/probe.html` (`15-11-PLAN.md` Task 1)**:
  - Task 1 deletes `app/wrangler.spike.jsonc` and `app/spike/` and adds only a comment to `.planning/phases/15-.../15-probe-walk.mjs`. Running `node .planning/phases/15-.../15-probe-walk.mjs` afterwards will throw `ENOENT` on `cpSync`.

### Suggestions
- Add an explicit one-line warning in Row 29 step 6: *"Delete only those Home Screen icons; do not remove sprinkl.es in Safari Website Data (Safari groups try.sprinkl.es under sprinkl.es, so removing it would erase your sprinkl.es recipes)."*
- In `15-probe-walk.mjs` (`15-11` Task 1), add an `if (!existsSync(...))` check at startup that prints `NOTE spike files removed in plan 15-11` and exits `0` cleanly instead of crashing.

### Risk Assessment
**LOW** — Straightforward cleanup with authoritative outside verification; adding the Safari Website Data warning prevents accidental local data loss on Mark's devices.

---

## 15-12

### Summary
Plan `15-12` closes the two remaining proof gaps for `OFFL-02` / `D-05` before `Update` deploys to `sprinkl.es` or runs on the iPad: (1) `15-offline-walk.mjs --pens` tests all six pen/draft flows (`plan`, `record`, `amend` via `correct`, `amend` via `record-a-tasting`, `create`, and `edit`) across a real production-build service worker update pressed *inside* the 250 ms debounce window, and (2) `markNextBuild` + `spikeDeps` (`--next-build`) in `app/scripts/deploy-spike.mjs` stamps a distinct `index.html` precache revision on a second deploy of the same commit. **Source verification caught a major UI-routing error in Task 1's `amend record-a-tasting` instruction (`BatchRow.jsx` has no such opener at `1366`!) and confirmed that zero seeded recipes offer `Edit`.**

### Strengths
- **Tests real browser reloads inside the 250 ms debounce across every `draft.js` kind (`app/src/domain/draft.js:58-59`)**: Directly addresses `15-RESEARCH.md` Q2 & Q3 (where 12/12 un-awaited reloads lost the newest typing, and 5 of 6 pens previously had only jsdom remount coverage) and verifies both restored UI field text, `DRAFT_KEPT_STATUS`, and IndexedDB `drafts` store `kind` + `amendOpener`.
- **Clean `--next-build` isolation from production `deploy.mjs`**: Wrapping `spawn` via `spikeDeps` in `app/scripts/deploy-spike.mjs` leaves `app/scripts/deploy.mjs:130-132` untouched (so `npm --prefix app run deploy -- --next-build` still fails `GATE FAIL args`), while running `markNextBuild` right after `vite build` so `scanDist`, `holdsSecret`, `stageDigest`, and `RECHECK` still validate the exact uploaded bytes.

### Concerns
- **[HIGH] `BatchRow.jsx` has NO control that opens `amendOpener: 'record-a-tasting'` — following Task 1's instruction will either fail or test the wrong opener (`15-12-PLAN.md` Task 1 vs `app/src/ui/useBatchRecording.js:287-333`, `app/src/ui/VersionRow.jsx:489`, `app/src/ui/RecipeList.jsx:279`, `app/src/ui/useRouteIntents.js:54`)**:
  - `15-12` Task 1 instructs: *"`amend record-a-tasting`: a seeded saved batch, the control that opens it with `amendOpener` `record-a-tasting` (read its name from `BatchRow.jsx` and the page)."*
  - **Verified against source**:
    1. `BatchRow.jsx` has **only `Correct`** (`opener: 'correct'`); pressing `Add tasting` inside a `Correct` pen calls `handleAddTasting()` (`app/src/ui/useBatchRecording.js:340`), which leaves `amendOpener === 'correct'`!
    2. `VersionRow.jsx:489`'s `Record tasting` button in the recipe band renders **only below `724px`** (`useBatchRecording.js:287,318`, `.planning/phases/13-the-component-library/13-route-shots.mjs:119`), whereas `15-offline-walk.mjs --pens` runs at **`1366 x 1024`**!
    3. At `1366`, the **only** control in the app that opens a batch with `amendOpener: 'record-a-tasting'` is **`Record tasting` on Home (`/`, `app/src/ui/RecipeList.jsx:279`)**, which renders `<Link to={tastingPath} state={{ startTasting: true }}>Record tasting</Link>` on an `AWAITING_TASTING` recipe (e.g., Mexican Chocolate `V3Batch` or Coconut `V2Batch` — NOT Olive Oil `augustSecondBatch`, which already has a tasting!), consumed by `app/src/ui/useRouteIntents.js:54` (`onStartAmending(target, { opener: 'record-a-tasting' })`).
- **[MEDIUM] Zero seeded versions in `app/src/data/seed-recipes.js:45-69` are editable first versions (`15-12-PLAN.md` Task 1 vs `app/src/domain/firstVersion.js:25-32` & `app/src/domain/creationSave.js:25,70`)**:
  - Task 1 says *"read which seeded version offers Edit from the page; if none does, make one through `/notebook/new` and save it first"* and Flagged Assumptions assumes *"The seed holds ... a first version that offers Edit"*.
  - Source check of all 8 groups in `app/src/data/seed-recipes.js:45-69` against `firstVersionRefusal` (`app/src/domain/firstVersion.js:25-32`) proves **none** is editable: every root version in the seed either has a saved batch (`oliveOil`, `pineapple`, `coconut`, `strawberry`, `mocha`, `mexicanChocolate`) or a child version (`standardBaseV1 -> V2`, `underbellyLightBaseV1 -> V2`). Creating a recipe first via `/notebook` -> New recipe -> Start -> adding >= 1 library ingredient with valid positive grams (`app/src/domain/creationSave.js:25,37-40,70`) -> Save recipe -> `Edit` is **always** required.
- **[MEDIUM] `spikeDeps(argv)` flag-stripping edge case if combined with `--placeholder` or extra args (`15-12-PLAN.md` Task 2 vs `app/scripts/deploy.mjs:130-132`)**:
  - If `spikeDeps` strips `--next-build` via `argv.filter(a => a !== '--next-build')`, then `node app/scripts/deploy-spike.mjs --next-build --placeholder` hands `['--placeholder']` to `runDeploy` (`app/scripts/deploy.mjs:130`), which skips `npm run build` (`line 227`) and uploads the static placeholder while silently ignoring `--next-build`! `spikeDeps` should only strip `--next-build` when `argv.length === 1 && argv[0] === '--next-build'`, passing any multi-arg `argv` untouched so `runDeploy`'s `args` gate (`line 131`) rejects it.
- **[LOW] Revision format in `markNextBuild(distDir, stamp)` (`15-12-PLAN.md` Task 2)**:
  - Workbox `injectManifest` emits `"revision":"<32-hex-md5>"` for `index.html` in `sw.js`. Deriving the new revision as a 32-char lowercase hex SHA-256 slice of `stamp` (`createHash('sha256').update(stamp).digest('hex').slice(0, 32)`), while putting the readable `stamp` in `<meta name="sprinkles-spike-build" content="...">`, keeps `sw.js`'s manifest syntax identical to Workbox's own output and avoids special-character escaping issues.

### Suggestions
- Update `15-12` Task 1's `amend record-a-tasting` entry to start at `/` (Home) and click `Record tasting` (`app/src/ui/RecipeList.jsx:279`) on an untasted seeded recipe (such as Mexican Chocolate or Coconut), which opens `/notebook/:recipeId/:versionId/batch/:batchId` via `useRouteIntents.js:54` with `amendOpener: 'record-a-tasting'`.
- State directly in `15-12` Task 1 that no seeded recipe offers `Edit` (`seed-recipes.js:45-69`), and specify the exact creation flow (`/notebook` -> New recipe -> Start -> add 1 ingredient from picker + type grams -> Save -> click `Edit`).
- Restrict `spikeDeps(argv)` to accept **only** `[]` or `['--next-build']` (leaving any other `argv` unstripped so `deploy.mjs:131` fails `GATE FAIL args`), and hash `stamp` to 32-char lowercase hex for `sw.js`'s `revision`.

### Risk Assessment
**MEDIUM** — Essential data-safety proof for `OFFL-02` / `D-05`; fixing the `record-a-tasting` opener path (`RecipeList.jsx:279` instead of `BatchRow.jsx`) and tightening `spikeDeps(argv)` ensures all six draft kinds are genuinely exercised at `1366`.

---

# Cross-Plan Synthesis & Overall Assessment

### Phase Goal Alignment
Across all 12 plans, the phase design thoroughly satisfies **`OFFL-01`**, **`OFFL-02`**, **`OFFL-03`**, and **Success Criteria 1–4**:
- **Evidence before commitment (`D-01`–`D-04`)**: Deploying the real worker to `try.sprinkl.es` (`15-01`, `15-02`, `15-04`, `15-05`) behind an isolated 15-minute Cloudflare Access application settles Safari/iPadOS Home Screen login, manifest credentials, expired/revoked session behavior (feeding Phase 17's `SIGN-04`), and `persist()` heuristics *before* `15-06` finalizes Decision 12 or `15-09` builds the Home Screen advice.
- **Library-first & zero-literal discipline (`COMP-01`, `COMP-03`, `D-15`)**: `BarButton` and `ReadingLayout`'s `.sc-advice` rules land in `15-03` before `15-07`, `15-08`, and `15-09` consume them, and `app/sw/` stays outside `app/src/` so `hosting-repo.test.js` continues enforcing zero `fetch(` calls in app code until Phase 16.
- **Hardware proof before teardown**: Running `--next-build` (`15-12`) on `try.sprinkl.es` in `15-10` proves live pen preservation across `Update` on Mark's iPad before `15-11` removes the spike infrastructure.

### Top Must-Fix Findings Before Execution (Summary of `HIGH` Severity Items)
1. **`15-03` (`BarButton.css` & `ComponentsActions.jsx` vs `13-board-check.mjs`)**:
   - Port `[data-state="hover"]` and `[data-state="pressed"]` in `BarButton.css` (from `p15.py:53-54`, matching `Button.css:52,61` and `BarStatusItem.css:39,51`) and pass `data-state` props on stills `1–3` in `ComponentsActions.jsx` — omitting them causes `13-board-check.mjs` (`13-board-check.mjs:433-466`) and `components-ring.test.js:209` to fail.
   - Use `tag="Hover · fine pointer only"` (not `"Hover"`) on cell `#1` in `ComponentsActions.jsx` (`round-3-amendment.html:1291`, `13-board-check.mjs:454-456`).
   - Update the two `@media`-block ratchets in `app/src/styles/shell.test.js:91-96` and `143` when adding `@media (hover: hover)` to `shell.css`.
2. **`15-07` (`useKeptDraft.js` in-flight write race)**:
   - Chain `repository.saveDraft(record)` onto an `inFlightWriteRef` promise in `useDraftWriter` (`app/src/ui/useKeptDraft.js:45-54`) and return `inFlightWriteRef.current` when `pendingDraftRef.current === null`, so `flushAllKeptDrafts()` awaits any write whose 250 ms timer or `visibilitychange` fired moments before `Update` was pressed. Also avoid the word `cancelled`/`canceled` even in comments in `useKeptDraft.js` (`RecipePage.shell.test.js:608-625`).
3. **`15-08` (`PrivacyPage.jsx` `#what-stays` scroll under sticky bar)**:
   - At `1366 x 1024`, `h2#what-stays` sits at `y ≈ 570px` (already inside the `1024px` viewport), so `heading.focus()` does **not** scroll at all and will fail `PASS arrival under the bar`. Call `whatStaysRef.current?.scrollIntoView({ block: 'start' })` (which honors `shell.css:70` `scroll-padding-top`) + `focus({ preventScroll: true })` (with a `typeof ... === 'function'` guard for jsdom).
4. **`15-12` (`amend record-a-tasting` opener at `1366`)**:
   - `BatchRow.jsx` has no `record-a-tasting` opener and `VersionRow.jsx:489`'s band button only renders below `724px`. Direct `15-offline-walk.mjs --pens` to click `Record tasting` on Home (`/`, `app/src/ui/RecipeList.jsx:279`) for an untasted seeded recipe (Mexican Chocolate or Coconut), which routes through `useRouteIntents.js:54` with `amendOpener: 'record-a-tasting'`.
5. **`15-02`, `15-06`/`15-09`, `15-10`, `15-11` Cross-Plan Seams**:
   - **`15-02` Wave ordering & Worker diagnostic names**: Either make `15-02` `depends_on: ["15-01"]` so `$S/dist-02/sw.js` exists in Task 2, or specify the Workbox manifest format directly; parameterize hardcoded `'sprinkles'` error hints in `app/scripts/deploy.mjs:316,326,386,396` with `site.workerName`.
   - **`15-06` + `15-09` step leads & `clearing` conformance**: Keep trailing periods on `steps[].lead` (`"Export."`, `"Add to Home Screen."`, `"Import."`) to match `p15.py:149-151` and `Steps.jsx:34`, and handle the extra `clearing` `<Body>` paragraph's index/`box.y` shift in `15-policy-conform.mjs`.
   - **`15-10` `15-check.sh`**: Pass all four board specs (`13-board-actions.mjs`, `13-board-pieces.mjs`, `13-board-sheet.mjs`, `15-board-library.mjs`) plus `--selftest --complete` to `13-board-check.mjs`.
   - **`15-11` Row 29**: Warn Mark **not** to delete `sprinkl.es` in Safari Website Data when cleaning up `try.sprinkl.es` (`14.1-dashboard-readings.md:333`: Safari groups subdomains by registrable domain).

### Overall Phase Risk: **MEDIUM**
The phase tackles genuinely tricky browser-edge interactions (service workers behind Cloudflare Access OTP redirects, iPadOS standalone storage isolation, and zero-data-loss reload handoffs), and the wave structure mitigates external risk well through the `try.sprinkl.es` spike. Resolving the concrete codebase-ratchet and browser-mechanics issues identified above (`15-03`, `15-07`, `15-08`, `15-09`, `15-12`) before execution will prevent avoidable build/conformance failures and close a real kept-draft race condition.


---

## Consensus Summary

Both reviewers covered all 12 plans and cited `file:line` evidence, so both carry full weight. Astra (about 6 minutes) rates the phase HIGH risk and says revise before execution; Carbon (about 27 minutes) rates it MEDIUM with a must-fix list. Astra raised 13 HIGH concerns and Carbon 10. Their angles differ as before: Astra attacks state, timing and whether the evidence proves what the plan claims; Carbon finds the existing tests, board checks and scripts the plans would break. Nothing here has been checked by Bishop yet: every finding below is a reviewer's claim until the replan confirms it against the source.

### Agreed Strengths

- The route matcher held equal to the Worker's by a parity test, extending the existing route sweep (`app/worker/index.test.js`), is the right shape for 15-01.
- Reusing the gated deploy pipeline for the spike (15-02) keeps the digest and validation guarantees.
- The spike on `try.sprinkl.es` puts the uncertain device behaviour in front of decision 12 and keeps the risk away from production.
- Awaiting repository writes before Update reloads is the right direction for 15-07, and real reloads across every draft kind (15-12) are the right evidence.
- Library-first ordering: 15-03 lands the bar button and the titled block before 15-07, 15-08 and 15-09 use them.

### Agreed Concerns

1. **15-07, the kept-draft flush can reload over unwritten typing (HIGH from both).** `useKeptDraft.js:45-54` clears the pending record before its write starts, so a flush that sees "nothing pending" can return while a debounce write is still in flight. Astra adds three more holes in the same contract: `saveDraft()` resolving `false` (a refused write, `repository.js:475-484`) is treated as success; a rejected flush is not retried on a second press; and typing during the second flush is not drained.
2. **15-02 is not independent of 15-01 in Wave 1 (Astra HIGH, Carbon MEDIUM).** Task 2 reads a built `sw.js` that only exists once 15-01 has added the plugin; `depends_on` is empty.
3. **15-03's specimens cannot pass the board check as written (Carbon HIGH, Astra MEDIUM).** Forbidding `[data-state]` rules leaves the hover, pressed and focus stills identical, and the hover cell's tag must read "Hover · fine pointer only". Carbon adds that the new `@media (hover: hover)` block breaks two ratchets in `shell.test.js`.
4. **15-05's device rows can miss what decision 12 needs (Astra HIGH, Carbon MEDIUM).** The Home Screen probe is a separate storage container from the Sprinkles Home Screen app, a carried session can skip the login the row is meant to exercise, and opening `/privacy` in the run-out row is answered from the cache (or re-issues the cookie) and does not prove the login's return path.
5. **15-12's pen fixtures do not open the pens they name (HIGH from both, different pens).** Astra: `/notebook/new` redirects away with no creation draft (`CreationRoute.jsx:35-46`). Carbon: `BatchRow.jsx` has no `record-a-tasting` opener at 1366, and no seeded version is an editable first version.
6. **15-09's conformance check will fail against the board (Carbon HIGH, Astra MEDIUM).** Mark's amended words and the extra `clearing` paragraph differ from the snapshot the check compares exactly; step leads must keep their trailing periods (15-06 records them).
7. **15-10's new-build row and engine coverage (both).** Row 26 does not establish that build B reached `waiting` before the session ran out; the walks are WebKit-only while the roadmap line for 15-01 says WebKit and Chromium.
8. **15-08, same-page hash arrival is not handled (Carbon MEDIUM, Astra LOW).**

### Single-reviewer HIGHs worth the replan's attention

- Astra, 15-02: Cloudflare redirects `/probe.html` to `/probe`, which the planned matcher treats as an app route, so the probe is unreachable once the worker controls the page (reproduced by the reviewer in local WebKit).
- Astra, 15-01: the verify commands chain `tests && A; B; ...`, so a later success can hide a failed test.
- Astra, 15-06: a `require` answer leaves OFFL-03 unmet with no completion rule, and 15-10 still depends on a skipped 15-09.
- Astra, 15-10 and 15-11: a failed device row still ends in "main is safe", and teardown needs only that readings were quoted, not that they passed.
- Carbon, 15-02: `deploy.mjs` error hints name the production Worker `sprinkles` when the spike Worker fails.
- Carbon, 15-08: `heading.focus()` alone does not scroll `#what-stays` under the bar at 1366x1024, so the arrival check fails.
- Carbon, 15-10: `15-check.sh` leaves out two board specs and `--selftest`.
- Carbon, 15-11: clearing `try.sprinkl.es` in Safari Website Data removes `sprinkl.es` too (grouped by registrable domain).

### Divergent Views

- **Overall risk.** Astra: HIGH, revise before execution, because the acceptance rules let unproved or failed evidence pass. Carbon: MEDIUM, the spike host contains the risk and the fixes are concrete.
- **How deep the 15-07 fix goes.** Carbon proposes one `inFlightWriteRef` chained onto the write. Astra asks for a full durable-write contract (refusals, retries, generations, ended writers) with deferred-promise tests.
- **15-08's storage line.** Astra questions `LIFTED_BY_GRANT` generalising one device's reading and returning `no-answer` before reading `persisted()`; Carbon instead raises false positives in `isSafariTab` for in-app web views. Neither contradicts the other.
- **15-12's build B.** Astra wants a transition between genuine builds with different asset hashes; Carbon accepts the stamped build and tightens the flag handling.
