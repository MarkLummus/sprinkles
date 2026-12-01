---
phase: 14
reviewers: [codex, opencode]
reviewed_at: 2026-12-01T20:24:15Z
plans_reviewed: [14-01-PLAN.md, 14-02-PLAN.md, 14-03-PLAN.md, 14-04-PLAN.md, 14-05-PLAN.md, 14-06-PLAN.md]
models:
  codex: "gpt-6.1-sol (reasoning=high)"
  opencode: "openrouter/google/gemini-4-carbon#high"
model_sources:
  codex: "banner"
  opencode: "pinned"
---

# Cross-AI Plan Review — Phase 14

<!-- gsd:plan-revision-conflicts:begin -->
## Plan-Revision Conflicts
<!-- gsd:plan-revision-conflicts:end -->

## Codex Review

Reviewed all **6 plans** against repository HEAD `cfe52838`, including focused probes of the policy board and import validation. The proposed Worker and deploy scripts do not exist yet, so their behavior is assessed from the specified implementation. Cloudflare dashboard state remains unverified.

## 14-01

**Summary:** A well-scoped library amendment that fits the existing components and approved design. The implementation instructions are unusually precise, with appropriate browser measurements.

**Strengths**

- The spacing changes target the correct existing rules: the title currently uses `--gap-hair`, while section headings already have their own margins. This supports changing title clearance without disturbing section spacing. Evidence: [ReadingLayout.css:12](/Users/mark/Documents/projects/sprinkles/app/src/ui/library/ReadingLayout.css:12).
- Keeping the gallery’s nine-heading specimen is correct. It represents a layout example, and its data and tests explicitly preserve those nine headings. Evidence: [ComponentsPieces.jsx:573](/Users/mark/Documents/projects/sprinkles/app/src/ui/ComponentsPieces.jsx:573), [ComponentsPage.test.jsx:332](/Users/mark/Documents/projects/sprinkles/app/src/ui/ComponentsPage.test.jsx:332).
- Excluding `.sc-amended` from measurement addresses a real mismatch: the current engine treats any remaining `sc-` class as a library element. Evidence: [13-board-check.mjs:137](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-board-check.mjs:137).

**Concerns**

- **LOW — Verification expects output that the test does not produce.** The plan requires the verbose output to show the new assertion passing, but it adds assertions inside an existing test. Successful assertions do not get individual report lines. Evidence: [14-01-PLAN.md:230](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-01-PLAN.md:230), [components-ring.test.js:203](/Users/mark/Documents/projects/sprinkles/app/tests/components-ring.test.js:203).
- **LOW — Screen-reader behavior remains assumed.** The contract explicitly records that the list has had no screen-reader run. DOM assertions establish markup, but cannot establish how VoiceOver announces the hidden numbers and list positions. Evidence: [CONTRACT.md:70](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/CONTRACT.md:70).

**Suggestions**

- Give the clearance measurement a separately named test, or require the enclosing test to pass.
- Add a short VoiceOver check to an existing device row if the announcement claim is retained.

**Risk Assessment: LOW.** The changes are localized and supported by existing tests and browser infrastructure.

## 14-02

**Summary:** The page composition, route placement and Home link fit the source. However, the prescribed conformance checker contains a deterministic false failure.

**Strengths**

- `ReadingLayout` already exposes exactly the required composition points: Back link, title ref, date and direct children. The existing arrival-focus pattern is reusable. Evidence: [ReadingLayout.jsx:14](/Users/mark/Documents/projects/sprinkles/app/src/ui/library/ReadingLayout.jsx:14), [ComponentsPage.jsx:15](/Users/mark/Documents/projects/sprinkles/app/src/ui/ComponentsPage.jsx:15).
- Placing the foot link after the loading/body expression correctly covers loading, populated and empty Home states without changing `HomeBody`. Evidence: [RecipeList.jsx:55](/Users/mark/Documents/projects/sprinkles/app/src/ui/RecipeList.jsx:55).

**Concerns**

- **MEDIUM — The conformance comparison includes board annotations in the root’s text.** The plan compares collapsed text for `.sc-read` itself. The approved board contains four `aside.lb-margin` descendants inside that root. Excluding those asides from the measured element list does not exclude their words from the root’s `textContent`. A focused probe found 3,868 characters with annotations versus 3,278 without them. A correct implementation therefore fails the prescribed comparison. Evidence: [policy-page.html:1259](/Users/mark/Documents/projects/sprinkles/.planning/sketches/019-policy-page/policy-page.html:1259), [14-02-PLAN.md:222](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-02-PLAN.md:222).

**Suggestions**

- Compute comparison text from a cloned board subtree with `aside.lb-margin` removed, while measuring geometry on the original DOM.
- Extend the self-test to prove that annotations are ignored but a changed policy word still fails.

**Risk Assessment: MEDIUM.** The feature itself is straightforward; the acceptance mechanism needs correction before execution.

## 14-03

**Summary:** Worker-first routing and scratch verification are sound choices. The proposed extension heuristic, however, does not meet HOST-03 for all data the app currently accepts.

**Strengths**

- Testing against the real asset service complements fake-binding tests and addresses the specific navigation fallback failure. The plan explicitly leaves SPA fallback disabled and exercises a navigation to missing JavaScript. Evidence: [14-03-PLAN.md:123](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-03-PLAN.md:123), [14-03-PLAN.md:145](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-03-PLAN.md:145).
- The source scan correctly accounts for comments: the existing font stylesheet contains a provenance URL but loads its font from a same-origin path. Evidence: [fonts.css:8](/Users/mark/Documents/projects/sprinkles/app/src/styles/fonts.css:8), [fonts.css:25](/Users/mark/Documents/projects/sprinkles/app/src/styles/fonts.css:25).

**Concerns**

- **HIGH — Valid imported records can have dotted IDs and become unreloadable.** Import validation requires nonempty strings, without excluding dots. `notebookPath` preserves dots through `encodeURIComponent`. I confirmed that a version ID `imported.v1` passes `validateStoreFile` and produces `/notebook/olive-oil-ice-cream/imported.v1`; the proposed Worker classifies that route as a file and retains its 404. Checking only seed IDs and `freshId()` misses this supported path. Evidence: [transfer.js:577](/Users/mark/Documents/projects/sprinkles/app/src/store/transfer.js:577), [notebookPaths.js:20](/Users/mark/Documents/projects/sprinkles/app/src/ui/notebookPaths.js:20), [14-03-PLAN.md:126](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-03-PLAN.md:126).
- **MEDIUM — Missing-file handling has additional holes.** The specified predicate falls back to HTML for `/assets/gone`, `/assets/gone%2Ejs` and `/assets/gone.js/`. A focused probe of that predicate confirmed these classifications. The eleven-request table covers none of them. Evidence: [14-03-PLAN.md:128](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-03-PLAN.md:128).

**Suggestions**

- Distinguish known application route shapes from static-file namespaces instead of treating every extensionless path as an application route.
- Always retain missing responses under `/assets/` and `/fonts/`, and test encoded paths, trailing slashes and dotted imported IDs.
- Preserve existing import compatibility; do not solve the hosting regression by newly rejecting previously valid IDs.

**Risk Assessment: HIGH.** The current design causes a reproducible direct-load regression for accepted records.

## 14-04

**Summary:** The command has strong credential handling and sensible gate tests. Its outside checks currently provide weaker assurance than the plan claims.

**Strengths**

- NUL-delimited Git status parsing, including both rename paths, correctly addresses filenames and moves across the ignored-folder boundary. Real throwaway repositories test the early refusal paths safely. Evidence: [14-04-PLAN.md:101](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:101), [14-04-PLAN.md:146](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:146).
- Reading credentials after tests/build and passing them through child environment objects avoids shell arguments and parent-environment mutation. The sentinel test checks those specific channels. Evidence: [14-04-PLAN.md:127](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:127), [14-04-PLAN.md:144](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:144).

**Concerns**

- **HIGH — A challenge response can falsely certify a public address.** Kind `other` accepts generic 403 responses and timeouts. Cloudflare documents that Browser Integrity Check can reject automated clients on `workers.dev` before the Worker runs. Such a response establishes that this probe was blocked, not that a browser cannot retrieve the app. Evidence: [14-04-PLAN.md:180](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:180), [Cloudflare workers.dev documentation](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).
- **MEDIUM — Version enumeration is incomplete.** The plan builds its inventory exclusively from `wrangler versions list --json`, but Cloudflare documents that command as returning the **ten most recent versions**. It also constructs version URLs using an unverified prefix assumption. “Every version address” is therefore not established. Evidence: [14-04-PLAN.md:197](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:197), [Wrangler command documentation](https://developers.cloudflare.com/workers/wrangler/commands/workers/#versions-list).
- **MEDIUM — Enumeration failure can skip checks after publication.** The specified VERSIONS parse failure exits with code 2 before OUTSIDE, contradicting the earlier guarantee that outside checks always run once deployment is attempted. Evidence: [14-04-PLAN.md:128](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:128), [14-04-PLAN.md:207](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:207).
- **MEDIUM — Source and artifact state can change after their checks.** Git is checked before a potentially lengthy suite, then Vite builds into shared, ignored `app/dist`. Nothing prevents edits or a second deploy between validation, scanning and Wrangler reading that directory. Evidence: [14-04-PLAN.md:119](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:119), [14-04-PLAN.md:205](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md:205), [app/.gitignore:10](/Users/mark/Documents/projects/sprinkles/app/.gitignore:10).

**Suggestions**

- Treat challenges and transient network failures as inconclusive; verify disabled routing state or require an additional browser check.
- Obtain an authoritative address inventory or verify the setting that disables all version routing. Any authenticated read must respect D-11.
- Run all known-address checks even if version discovery fails, then report the combined failure.
- Add a deploy lock, recheck the captured commit/tree before upload, and deploy the exact artifact that was scanned.
- Add tests for challenge responses, more than ten versions, enumeration failure and source changes during the suite.

**Risk Assessment: HIGH.** The command can report protection without proving it, despite otherwise careful credential controls.

## 14-05

**Summary:** The dashboard sequencing is clear and respects the portfolio boundary. A few promised authentication checks lack concrete execution steps.

**Strengths**

- The instructions explicitly use the Emails selector, prohibit Login Methods as the allow selector, and require a read-back of the saved policy. This addresses the dangerous configuration mistake directly. Evidence: [14-05-PLAN.md:163](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-05-PLAN.md:163).
- The configuration rule targets exactly the Sprinkles hostname, with an explicit expectation that nothing else in the zone changes. Evidence: [14-05-PLAN.md:168](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-05-PLAN.md:168).

**Concerns**

- **MEDIUM — Named backstops are not fully assigned.** The must-haves promise checks for plus-tagged addresses, another domain and empty input. The eventual Mac row includes only one unspecified off-list address. The extra cases could remain unperformed while being described as covered. Evidence: [14-05-PLAN.md:37](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-05-PLAN.md:37), [14-06-PLAN.md:183](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:183).
- **LOW — The one-month session read-back omits policy overrides.** The instructions set application duration, but do not explicitly confirm that the policy inherits it. Cloudflare documents that policy duration overrides application duration. Evidence: [14-05-PLAN.md:164](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-05-PLAN.md:164), [Cloudflare session management](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/).

**Suggestions**

- Assign the promised negative cases to a concrete check row, or narrow the stated verification coverage.
- Read back the policy’s effective duration as one month, including inheritance.

**Risk Assessment: MEDIUM.** The procedure is workable, but its verification claims exceed the written checks.

## 14-06

**Summary:** The handoff to Mark is practical and device scope is controlled. First-publication safety remains unresolved, and preparing human checks must remain distinct from passing them.

**Strengths**

- The checkpoint explicitly requires the merged, pushed `main` build and a recorded Access read-back before Mark deploys. It also surfaces replacement of an existing Worker. Evidence: [14-06-PLAN.md:101](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:101), [14-06-PLAN.md:121](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:121).
- The local walkthrough accurately separates UI navigation from Worker behavior. Its scratch server really does provide SPA fallback, so it cannot itself prove production routing; the plan acknowledges that limitation. Evidence: [14-06-PLAN.md:171](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:171), [08-walk-server.mjs:43](/Users/mark/Documents/projects/sprinkles/.planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs:43).

**Concerns**

- **HIGH — The possible first-deploy exposure window is not mitigated.** The threat register calls this mitigated by checking after upload. That detects persistent exposure; it cannot establish that no app content was public during creation. This conflicts with HOST-04’s unconditional requirement. Actual exposure is unproven, but so is the claimed protection. Evidence: [14-06-PLAN.md:269](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:269), [REQUIREMENTS.md:17](/Users/mark/Documents/projects/sprinkles/.planning/REQUIREMENTS.md:17).
- **MEDIUM — Device and served-page success remains pending.** The plan’s must-haves require rows to be written, while actual sign-in and injection checks are deferred. That is compatible with end-of-phase verification, but cannot establish those requirements until Mark reports results. Evidence: [14-06-PLAN.md:27](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:27), [14-06-PLAN.md:306](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:306).
- **LOW — Removal practice omits the iPhone.** This phase signs in on all three devices, but the clearing instructions name only iPad and Mac. The approved policy explicitly includes iPhone. Evidence: [14-06-PLAN.md:204](/Users/mark/Documents/projects/sprinkles/.planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md:204), [policy-page.html:1259](/Users/mark/Documents/projects/sprinkles/.planning/sketches/019-policy-page/policy-page.html:1259).

**Suggestions**

- Prove the pinned Wrangler’s creation sequence before publishing app assets, or establish a harmless initial Worker with disabled/protected alternate addresses before uploading the app.
- Keep affected requirements pending until the end-of-phase rows pass.
- Include iPhone site-data removal in the practice row.

**Risk Assessment: HIGH.** First-publication protection is a release blocker until its ordering is demonstrated.

Across the six plans, the dependency structure is coherent and the UI work is grounded in the existing code. Before execution, correct the policy comparison and routing rule. Before publication, resolve the outside-check false positives, incomplete address inventory and first-deploy protection guarantee.

---

## OpenCode Review

# Phase 14 Cross-AI Plan Review

All six plans (`14-01` through `14-06`) were verified directly against the repository source code, sketch boards (`.planning/sketches/018-control-library/`, `.planning/sketches/019-policy-page/`), Phase 13 conformance harnesses, Vite 8 build output, and Playwright WebKit.

---

## 14-01

### 1. Summary
Plan `14-01` implements Sketch 018's Reading-layout amendment (decisions 38–40, D-19: `12px` inter-block spacing, the new `Steps`/`Step` library piece, and `6px` room under the Page title), updates `13-board-check.mjs` to ignore the board's `.sc-amended` scoping wrapper, adds the amendment specimen stills to `/components` (`ComponentsPieces.jsx`) and `13-board-pieces.mjs`, and locks ring clearance in `app/tests/components-ring.test.js`. The CSS rules, port-rule compliance, and resolution of the nine-heading specimen question are well-grounded, **except for a guaranteed `board.tag !== page.tag` failure in `13-board-check.mjs`** caused by how the board engine parses `.lb-tag` nodes that contain `<b>approved 2026-11-30</b>`.

### 2. Strengths
- **Exact root-cause diagnosis of the current 3 `BOARD FAIL` lines**: In `.planning/sketches/018-control-library/page-pieces.html:9071`, Reading layout cell `#0` is wrapped in `<div class="sc-amended">`, which `isLib` in `.planning/phases/13-the-component-library/13-board-check.mjs:139` currently counts as a 15th `.sc-*` element against 14 on the app page, and the 9-cell `"Reading layout · amendment, approved by Mark 2026-11-30"` section is absent from `.planning/phases/13-the-component-library/13-board-pieces.mjs:85-93`. Excluding `.sc-amended` in `isLib` and registering cells `[2, 3, 8]` + `notTargets` `[0, 1, 4, 5, 6, 7]` addresses all three failures cleanly.
- **Preserves `margin-block` port rule and library CSS invariants**: Updating `.sc-read .sc-h1` in `app/src/ui/library/ReadingLayout.css:13` from `margin-block: var(--gap-s) var(--gap-hair)` to `margin-block: var(--gap-s) var(--gap-xs)` preserves `margin-block` (`app/src/ui/library/pieces.test.jsx:407-417`) so it never collides with `app/src/ui/library/Heading.css:67`'s `margin-inline: calc(-1 * var(--app-pad-word))` when focused. All five rules of `Steps.css` satisfy `app/src/ui/library/library-source.test.js:68-118` (every selector part carries `.sc-`, tokens/keywords only, no `!important`).
- **Clean resolution of `14-PATTERNS.md:154`'s 9-heading flag**: Keeping `POLICY_SECTIONS` in `app/src/ui/ComponentsPieces.jsx:573-583` and the 9-heading assertion in `app/src/ui/ComponentsPage.test.jsx:332-351` keeps `/components` faithful to `page-pieces.html` Reading layout `#0` while `/privacy` (`14-02`) owns D-20's 8-section policy.
- **Avoids speculative component props**: Measuring focused title ring clearance on `reading-live` in `app/tests/components-ring.test.js:214-245` avoids adding a gallery-only `titleState` prop to `app/src/ui/library/ReadingLayout.jsx:14` (`CLAUDE.md:18`).

### 3. Concerns
- **[HIGH] `Still` `tag` props specified in Task 1 & Task 2 will fail `13-board-check.mjs`'s strict `board.tag !== page.tag` check**:
  - **Evidence**: `.planning/phases/13-the-component-library/13-board-check.mjs:206-209` reads `board.tag` from **only the first text child (`nodeType === 3`)** of `.lb-tag`:
    ```js
    const tagEl = cell.querySelector('.lb-tag');
    const firstText = [...(tagEl?.childNodes ?? [])].find((n) => n.nodeType === 3);
    return { tag: (firstText?.textContent ?? '').trim(), ... };
    ```
    In `.planning/sketches/018-control-library/page-pieces.html:9071`, cells 2, 3, and 8 are written `<span class="lb-tag">Steps, each led by its name<b>approved 2026-11-30</b></span>`, `<span class="lb-tag">Steps without a lead<b>approved 2026-11-30</b></span>`, and `<span class="lb-tag">At rest<b>approved 2026-11-30</b></span>` — so `board.tag` evaluates to `"Steps, each led by its name"`, `"Steps without a lead"`, and `"At rest"`. On `/components`, `13-board-check.mjs:217-218` reads the full `tagEl?.textContent.trim()` of `span.cp-tag` (`app/src/ui/ComponentsPieces.jsx:25`), and `13-board-check.mjs:418-420` fails with `FAIL ...: tag board=... app=...` whenever `board.tag !== page.tag`. Because `14-01-PLAN.md:113,176,178` instructs the executor to pass `tag="At rest · approved 2026-11-30"`, `tag="Steps, each led by its name · approved 2026-11-30"`, and `tag="Steps without a lead · approved 2026-11-30"`, all three stills will fail `13-board-check.mjs`.
- **[LOW] Exact-string whitespace sensitivity in `Step` (`lead` + `children`) under `13-board-check.mjs:162`**:
  - **Evidence**: `.planning/phases/13-the-component-library/13-board-check.mjs:162,273` sets `text: el.textContent.trim()` (without collapsing internal whitespace) and compares `b.text !== p.text`. In `Step({ lead, children })` (`14-01-PLAN.md:155`), if a caller copies HTML from `page-pieces.html` with a leading space (`<Step lead="End the sign-in."> In Cloudflare...</Step>`) or passes `lead=""` when checked with `lead !== undefined`, `p.sc-body` gets a double or leading space and fails `13-board-check.mjs`.
- **[LOW] `cp-stage--bleed` on bare `<Steps>` Stills pulls the specimen flush to viewport `x = 0` on `/components`**:
  - **Evidence**: `app/src/ui/ComponentsPage.css:160-165` sets `.cp-stage--bleed { display: block; padding: 0; margin-inline: calc(-1 * var(--gap-page)); }`. `ReadingLayoutSection` (`app/src/ui/ComponentsPieces.jsx:623`) uses `cp-stage--bleed` because `.sc-read` (`app/src/ui/library/ReadingLayout.css:7`) supplies its own `48px` (`--gap-page`) padding. `<Steps>` has `padding: 0`, so placing `<Steps>` directly inside `cp-stage--bleed` (`14-01-PLAN.md:180`) bleeds the step numbers out of the `48px` page gutter to `x = 0` visually (though `13-board-check.mjs:195` still passes because `origin` is `list[0]`).

### 4. Suggestions
- In `14-01` Task 1 step 4 (`14-01-PLAN.md:113`) and Task 2 step 4 (`14-01-PLAN.md:176,178`), change the `Still` `tag` props to `"At rest"`, `"Steps, each led by its name"`, and `"Steps without a lead"` so `page.tag` matches `13-board-check.mjs:207`'s `board.tag`.
- In `Step` (`14-01-PLAN.md:155`), guard `lead` with `Boolean(lead)` (`lead ? ... : children`) and add a behavior test for `lead=""` or leading-space JSX text, and consider adding `'Steps'` to the `it.each` list in `app/src/ui/library/pieces.test.jsx:420`.
- Wrap each `<Steps>` still in `<div className="cp-w640">` (`app/src/ui/ComponentsPage.css:93`, `640px >= 598.9px` `65ch` measure from `.planning/canvas-generators/libamend-measure.json:16`) instead of `cell="cp-cell--bleed" stage="cp-stage--bleed"` so `<Steps>` keeps its `598.9px` block width without bleeding past `/components`'s `48px` left margin.

### 5. Risk Assessment
**MEDIUM** — The library CSS and component design are minimal and low-risk, but the `Still` `tag` mismatch against `13-board-check.mjs:206-209,418-420` is a deterministic verification failure until the three `tag` strings in the plan are corrected.

---

## 14-02

### 1. Summary
Plan `14-02` creates `/privacy` (`app/src/ui/PrivacyPage.jsx`), wires it into `app/src/router.jsx`, adds the single Standalone `TextLink` inside `p.home__foot` on Home (`app/src/ui/RecipeList.jsx` + `app/src/styles/home.css`), and builds `.planning/phases/14-the-hosted-address-behind-the-login/14-policy-conform.mjs` to check `/privacy` and Home side-by-side against Sketch 019 in WebKit, run a `--selftest` mutation, walk `Tab` -> `Enter`, and verify `POLICY_MARKER` in Vite's production JS bundle. The component composition and existing-suite compatibility are very strong, **with one HIGH harness path-normalization trap on macOS `$TMPDIR`** and one minor geometry target oversight on Home's bottom gutter.

### 2. Strengths
- **Surgical `RecipeList.jsx` placement avoids breaking existing `HomeBody` tests**: Placing `<p className="home__foot">` inside `RecipeList` (`app/src/ui/RecipeList.jsx:57-65`) *after* `{versions === null ? ... : <HomeBody ... />}` (correcting `14-PATTERNS.md:100`) keeps the link present across loading, empty-shelf, and populated states while leaving `HomeBody`'s anchor-count test (`expect(tags).toHaveLength(12)` at `app/src/ui/RecipeList.test.jsx:793`) untouched.
- **Full compliance with scan and token contracts**: Because `ui/PrivacyPage.jsx` is absent from `FROZEN_EXISTING_JSX` (`app/src/ui/tabindex-scan.test.js:66-117`), `isNewFile` (`tabindex-scan.test.js:133,679-683`) automatically enforces library-only headings and links. `.home__foot { margin: var(--gap-l) 0 0; }` passes `app/src/styles/home.test.js:33-50` (scoped under `.home`, token-only, no extra `@media`) and `tabindex-scan.test.js:281-286` (no `.sc-` selector outside `ui/library/`).
- **Verified element counts and bundle marker**: Direct inspection of `.planning/sketches/019-policy-page/policy-page.html:1259` confirms all 36 `.sc-*` elements (`1` `.sc-read`, `1` `.sc-link--back`, `1` `.sc-back`, `1` `.sc-h1`, `1` `.sc-date`, `8` `.sc-h2`, `13` `p.sc-body` — 10 top-level + 3 inside steps — `1` `ol.sc-steps`, `3` `li.sc-step`, `3` `.sc-step__n`, `3` `.sc-step__lead`), matching `14-02-PLAN.md:26,115,228` and proving `POLICY_MARKER` survives Vite 8 (`app/package.json:23`) ahead of Plan `14-04`.

### 3. Concerns
- **[HIGH] Unnormalized `PROBE_DIST` in `14-policy-conform.mjs` will get `404 Not found` on every request on macOS if `path.resolve()` is omitted**:
  - **Evidence**: `14-02-PLAN.md:222` runs `S="${TMPDIR:-/tmp}/sprinkles-14" ... PROBE_DIST="$S/dist-14-02" node "$P/14-policy-conform.mjs"`. On macOS, `$TMPDIR` ends with a trailing slash (`/var/folders/.../T/`), producing `//sprinkles-14/dist-14-02`. In `.planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs:39,48`, `path.join(root, relPath)` collapses `//` to `/` in `filePath` while `root` retains `//`, so `!filePath.startsWith(root)` evaluates to `true` and **every request returns `404 Not found`** (verified live against `08-walk-server.mjs`; see `.planning/phases/13-the-component-library/13-board-check.mjs:54-56`). `14-02-PLAN.md:176-178` specifies passing `PROBE_DIST` to `startServers` without requiring `path.resolve(process.env.PROBE_DIST)`.
- **[MEDIUM] Home bottom-gutter check in `14-policy-conform.mjs` measures `div.home` (`0px`) instead of `div.list-page` (`48px`)**:
  - **Evidence**: `14-02-PLAN.md:170` cites `home-link.html`'s measured `48px` below the link (`.planning/canvas-generators/policy-measure.json:49`), and Task 3 step 2 (`14-02-PLAN.md:209`) instructs comparing `"the foot's bottom to its parent's bottom (within 0.5px)"`. In both `app/src/ui/RecipeList.jsx:56-65` and `.planning/sketches/019-policy-page/home-link.html:144389`, `p.home__foot`'s `parentElement` is `div.home` (`padding: 0`, `app/src/styles/home.css:15-19`), where `parent.bottom - foot.bottom` is trivially `0px`. The `48px` (`--gap-page`) bottom gutter belongs to the grandparent `div.list-page` (`app/src/styles/app.css:383`).
- **[LOW] `.home__foot` orphan-rule guard not added to `app/src/styles/home.test.js`**:
  - **Evidence**: `app/src/styles/home.test.js:239-242,253-256` pairs each added top-level `.home__*` rule (`.home__row-draft`, `.home__loading`) with a test asserting `RecipeList.jsx` renders that class name once so the CSS rule cannot become an orphan.

### 4. Suggestions
- Explicitly require `const DIST = path.resolve(process.env.PROBE_DIST);` in `14-policy-conform.mjs` (`14-02-PLAN.md:176`) and use `S="${TMPDIR%/}/sprinkles-14"` in `<verify>` (`14-02-PLAN.md:222`).
- In `14-policy-conform.mjs` step 2 (`14-02-PLAN.md:209`), compare `foot.closest('.list-page').getBoundingClientRect().bottom - foot.querySelector('a.sc-link').getBoundingClientRect().bottom` (which measures the actual `48px` bottom gutter on both board and app) in addition to `div.home`.
- Add a `.home__foot` rule + single-renderer check in `app/src/styles/home.test.js` matching lines `245-257`.

### 5. Risk Assessment
**LOW-MEDIUM** — The React route, approved copy (with D-22 and D-24), and `home.css` addition are straightforward and non-invasive; normalizing `PROBE_DIST` via `path.resolve()` prevents the macOS `08-walk-server.mjs` `404` trap.

---

## 14-03

### 1. Summary
Plan `14-03` adds root `.gitignore` secret/wrangler patterns, creates `app/wrangler.jsonc` (`workers_dev: false`, `preview_urls: false`, `run_worker_first: true`, custom domain `sprinkles.marklummus.com`) and `app/worker/index.js` (asset-first SPA/404 fallback + `Cache-Control: no-transform` on HTML), pins `wrangler@4.169.0` via `--package-lock-only`, and adds unit tests (`app/worker/index.test.js`), repository static scans (`app/tests/hosting-repo.test.js`), and a live `wrangler dev` walk (`14-worker-walk.mjs`). The Worker routing design is sound, **but `app/tests/hosting-repo.test.js`'s blanket ban on `import.meta.env` under `app/src` directly collides with existing frozen code in `app/src/ui/FoldRow.jsx:25`**.

### 2. Strengths
- **Closes Pitfall 5 completely (including browser navigations to missing assets)**: Omitting `not_found_handling` and setting `assets.run_worker_first: true` in `app/wrangler.jsonc` ensures `env.ASSETS.fetch` returns a raw `404` on misses, allowing `app/worker/index.js` to return `404` even on `Sec-Fetch-Mode: navigate` + `Accept: text/html` requests to `/assets/index-NOPE.js`, verified against real `workerd` in `14-worker-walk.mjs`.
- **Clean monorepo/worktree hygiene**: Settling Disagreement 8 inside `app/` avoids a second lockfile, and using `npm install --package-lock-only --save-dev --save-exact wrangler@4.169.0` plus a scratch `npm ci --ignore-scripts` and `pin(v)` comparison across all 107 existing `app/package-lock.json` packages avoids mutating the shared `app/node_modules` symlink across linked worktrees (`13-02-PLAN.md:82-87`).
- **Verified seed ID safety**: All 39 seeded recipe, version, and batch IDs in `app/src/data/seed-recipes.js:87-90` and UUIDs from `app/src/domain/id.js:6-37` contain zero `.` characters, so extension-based route detection never misfires on reload.

### 3. Concerns
- **[HIGH] `app/tests/hosting-repo.test.js` forbidding `import.meta.env` under `app/src` WILL IMMEDIATELY FAIL on `app/src/ui/FoldRow.jsx:25`**:
  - **Evidence**: `14-03-PLAN.md` `must_haves.truths` (line 32) and Task 2 `<behavior>` (line 176) specify: *"no non-test .js or .jsx under app/src, comments stripped, contains fetch(, XMLHttpRequest, sendBeacon, WebSocket, EventSource or `import.meta.env`"*. Scanning `app/src` reveals `app/src/ui/FoldRow.jsx:25`:
    ```jsx
    if (typeof name !== 'string' && import.meta.env?.DEV) {
      throw new Error('FoldRow needs a string label or a string labelText');
    }
    ```
    `FoldRow.jsx` is on `FROZEN_EXISTING_JSX` (`app/src/ui/tabindex-scan.test.js:84`), governed by COMP-04 ("Existing destinations keep their controls and their look in this milestone"), and is not in `14-03`'s `files_modified`. Note that `14-RESEARCH.md:392` originally specified `"app/src has no VITE_ use"` — because Vite only injects user/environment secrets prefixed `VITE_`, whereas `import.meta.env.DEV` is Vite's built-in compile-time mode boolean. As written in `14-03`, `hosting-repo.test.js` will fail immediately on `FoldRow.jsx:25`.
- **[LOW] `hasFileExtension` in `app/worker/index.js` serves `200 index.html` for trailing-slash or extensionless static asset paths**:
  - **Evidence**: In `14-RESEARCH.md:191` and `14-03-PLAN.md:105`, `hasFileExtension(pathname)` tests `/\.[A-Za-z0-9]+$/.test(pathname.split('/').pop())`. For `/assets/index-NOPE.js/`, `pathname.split('/').pop()` is `""`, so `hasFileExtension` is `false` and a `GET` with `Accept: text/html` returns `200 index.html`; similarly `/assets/missing` or `/.well-known/anything` returns `200 index.html`.
- **[LOW] `wrangler dev` child-process cleanup in `14-worker-walk.mjs`**:
  - **Evidence**: `14-03-PLAN.md:114-131` spawns `wrangler dev` on a local port and runs 11 HTTP checks before stopping the child. If an HTTP request throws or times out outside a `try / finally`, an orphaned `workerd` process remains running in the background.

### 4. Suggestions
- In `14-03-PLAN.md:32,176`, narrow the `import.meta.env` check in `app/tests/hosting-repo.test.js` to forbid `VITE_` (e.g., `/\bVITE_/` and any `import.meta.env` access other than `.DEV` / `?.DEV`, matching `14-RESEARCH.md:392`), while keeping a "check bites" fixture proving `import.meta.env.VITE_SECRET` fails. Do not edit `app/src/ui/FoldRow.jsx`.
- In `app/worker/index.js`, also treat `pathname.startsWith('/assets/') || pathname.startsWith('/fonts/') || pathname.startsWith('/.')` as non-page requests so static/hidden prefixes never fall back to `index.html` even with a trailing slash or no extension.
- Wrap the HTTP probe loop in `14-worker-walk.mjs` in `try { ... } finally { child.kill('SIGTERM'); ... }` so `workerd` is always reaped on error.

### 5. Risk Assessment
**MEDIUM** — The `FoldRow.jsx:25` collision is a guaranteed red test as written, but narrowing the source scan rule back to `14-RESEARCH.md:392`'s `VITE_` intent resolves it cleanly with zero risk to existing UI code.

---

## 14-04

### 1. Summary
Plan `14-04` implements `npm --prefix app run deploy` (`app/scripts/deploy.mjs` and `app/scripts/deploy-checks.mjs`) with the D-09/D-21 git/clean-tree/origin/suite gates, `scanDist` and `holdsSecret` bundle checks, macOS Keychain secret injection isolated to `wrangler`'s child `env`, post-deploy `wrangler versions list --json` discovery, and the D-10 unauthenticated outside-the-login probe across main, HTTP, `workers.dev`, and version URLs, latched behind `WORKERS_DEV_SUBDOMAIN = undefined`. While the secret-handling boundary is well-designed, **there are two HIGH-severity runtime bugs (`exec` `.trim()` corrupting `git status --porcelain=v1 -z` on this repo's actual dirty state, and uncaught `new URL(location)` crashes in `classifyOutside`) plus two MEDIUM error-classification/cross-plan issues**.

### 2. Strengths
- **Strict secret containment (HOST-05, D-11)**: Keychain items are checked without `-w` at Gate 8, read with `-w` only after the test suite and Vite build pass (Step 11), scanned against `app/dist` via `holdsSecret` without logging the secret, and passed solely to `wrangler`'s `spawnSync` `env` via `childEnv` with `shell: false` (verified by a sentinel-token test).
- **Mechanical enforcement of TRUST-01 / POLICY-01**: Requiring `POLICY_MARKER` (`'Signing in leaves cookies in the browser'`) in `dist` JS before `SECRETS`/`DEPLOY` guarantees no build can ever be uploaded without the approved policy page.
- **Code-level pre-Access latch**: Keeping `WORKERS_DEV_SUBDOMAIN = undefined` in `14-04` ensures `npm --prefix app run deploy` refuses before running the suite until `14-06` records Mark's post-Access readings.

### 3. Concerns
- **[HIGH] `.trim()` on `exec` output (from `14-RESEARCH.md:232`) corrupts `git status --porcelain=v1 -z` whenever the first entry is an unstaged tracked modification (`' M ...'`) — which is the exact state of this repository today**:
  - **Evidence**: `14-04-PLAN.md:77` (`<read_first>`) directs the executor to `14-RESEARCH.md` Pattern 4 (`14-RESEARCH.md:232`), which writes:
    ```js
    const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', ...opts }).trim();
    ```
    In `git status --porcelain=v1 -z`, an unstaged modification to a tracked file begins with a **leading space** (`X = ' '`, `Y = 'M'`). Running `git status --porcelain=v1 -z --untracked-files=all` on this repository right now outputs `" M .impeccable/config.json\0 M .planning/STATE-ARCHIVE.md\0..."`. Calling `.trim()` strips that leading `' '` on the first entry, turning `" M .impeccable/config.json"` into `"M .impeccable/config.json"`, so `entry.slice(3)` parses the path as `"impeccable/config.json"` — missing the leading dot, bypassing `IGNORED_PREFIXES = ['.planning/', '.impeccable/']`, and **falsely failing `GATE FAIL clean: impeccable/config.json` on Mark's checkout**! Worse, all four real-git tests in `14-04-PLAN.md:134-139` only create **untracked** files (`?? .planning/a`, `?? .impeccable/b`, where `X = '?'`), so every test in `14-04` passes without catching the bug!
- **[HIGH] `classifyOutside` (`new URL(location)`) throws an uncaught `TypeError` on missing or relative `Location` headers, exiting `1` instead of `OUTSIDE FAIL` exit `2`, and `kind: 'http'` needs an explicit `https:` protocol check**:
  - **Evidence**: `14-RESEARCH.md:347` writes `const toTeam = isRedirect && new URL(location).host === teamHost;` and `14-04-PLAN.md:95-96,163-164` specifies `classifyOutside`. If any probed endpoint answers `3xx` with no `Location` header (`null`/`""`) or a relative `Location` (e.g., `Location: /`, which Workers static assets return on `/index.html`, `14-RESEARCH.md:185`, or `Location: /cdn-cgi/...`), `new URL(location)` without a base URL or `try/catch` throws `TypeError: Invalid URL`, crashing Node with exit `1` ("nothing changed on Cloudflare", `14-04-PLAN.md:102`) instead of logging `OUTSIDE FAIL` and exiting `2`. In addition, for `kind === 'http'`, `classifyOutside` must verify `parsed.protocol === 'https:' && parsed.host === mainHost` (otherwise `301` from `http://sprinkles...` to plain `http://sprinkles.../foo` passes!) and must fail on `4xx`/`5xx`/network errors (`14-04-PLAN.md:163` only lists failing `2xx` and `3xx` to another host).
- **[MEDIUM] Running `VERSIONS` (`wrangler versions list --json`) unconditionally after a failed `wrangler deploy` turns exit `1` into a false `OUTSIDE FAIL` security alarm (exit `2`)**:
  - **Evidence**: `14-04-PLAN.md:116,118,133` specifies that when `wrangler deploy` fails while main still redirects to Access, the outside check still runs and `deploy.mjs` exits `1` ("exit 1 when only wrangler failed"). Then Task 2 (`14-04-PLAN.md:194`) adds: *"After DEPLOY: VERSIONS runs `wrangler versions list --json` in the same child env. `versionIdsFrom` of its stdout gives the ids, and a throw is an OUTSIDE FAIL, exit 2."* Whenever `wrangler deploy` fails due to an expired/invalid token, network outage, or first-deploy failure before the Worker exists, `wrangler versions list --json` will also fail with non-JSON output, `versionIdsFrom` will throw, and `deploy.mjs` will exit `2` with a false security-exposure alarm! Furthermore, when `WORKERS_DEV_SUBDOMAIN === null`, `outsideTargets` ignores `versionIds` (`14-04-PLAN.md:165`), so spawning `wrangler versions list --json` with the API token is unnecessary.
- **[MEDIUM] Cross-plan test fragility when Plan `14-06` edits `WORKERS_DEV_SUBDOMAIN` from `undefined` to `'...'` or `null`**:
  - **Evidence**: `14-04-PLAN.md:91,101` sets `WORKERS_DEV_SUBDOMAIN = undefined` as the default `config.workersDevSubdomain`, and `14-06-PLAN.md:93` changes `WORKERS_DEV_SUBDOMAIN` in `app/scripts/deploy-checks.mjs` ("Change nothing else in the file"). If any test in `deploy.test.mjs` or `deploy-checks.test.mjs` asserts `WORKERS_DEV_SUBDOMAIN === undefined` or relies on the default `config` to test `GATE FAIL recorded` (rather than passing `config: { ...realConfig, workersDevSubdomain: undefined }` explicitly), `vitest` will fail in `14-06` Task 1 and block `deploy.mjs`'s own Step 9 test suite gate.
- **[LOW] `SECRETS` step (`security ... -w`) ACL-denial handling and ambient `CF_API_TOKEN` variables**:
  - **Evidence**: Step 8 (`14-04-PLAN.md:112`, without `-w`) checks item metadata without triggering macOS Keychain ACL prompts, whereas Step 11 (`14-04-PLAN.md:115`, with `-w`) triggers the Keychain prompt. If Mark clicks Deny or cancels at Step 11 (non-zero exit), `deploy.mjs` must fail cleanly with exit `1` *before* Step 12 (`DEPLOY`) without printing stdout/stderr. Also, Wrangler honors `CF_API_TOKEN` and `CF_API_KEY` in addition to `CLOUDFLARE_API_TOKEN`.
- **[LOW] Leading-slash normalization in `scanDist`**:
  - **Evidence**: Built `dist/index.html` names `/assets/index-<hash>.js` (leading `/`), while recursive `fs.readdirSync('app/dist')` yields `assets/index-<hash>.js` (no leading `/`). `14-04-PLAN.md:171,187` should define the exact `files[].name` format.

### 4. Suggestions
- Never `.trim()` the stdout of `git status --porcelain=v1 -z` (only `.trim()` single-line commands like `rev-parse` and `security ... -w`), and add a real-git test in `deploy.test.mjs` with a **tracked, unstaged modification** inside `.impeccable/` (`echo x >> .impeccable/config.json` after committing `.impeccable/config.json`) proving `GATE PASS clean` holds when `X === ' '`.
- In `classifyOutside`, parse `Location` via a safe helper `safeUrl(location, requestUrl)` wrapped in `try / catch`, require `url.protocol === 'https:'` for both `teamHost` and `mainHost` redirects, and add unit tests for `location: null`, `location: '/'`, `http://` redirect on `kind: 'http'`, and `status: 403` / `error: 'ENOTFOUND'` on `kind: 'http'`.
- In `deploy.mjs`, skip `VERSIONS` when `config.workersDevSubdomain === null`; and when `wrangler deploy` itself exited non-zero and `wrangler versions list --json` also exits non-zero, keep exit `1` (deploy failure) unless one of the reachable `OUTSIDE` probes actually fails (exit `2`).
- Explicitly require `deploy.test.mjs` to inject `config: { ...defaultConfig, workersDevSubdomain: undefined }` for the `recorded` gate test and `workersDevSubdomain: 'acct'` / `null` for full-chain tests, never asserting `WORKERS_DEV_SUBDOMAIN === undefined` in Vitest.
- Strip all `CLOUDFLARE_*` and `CF_*` keys in `childEnv` before setting `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `WRANGLER_SEND_METRICS: 'false'`, and check `status === 0 && value.length > 0` in Step 11 (`SECRETS`).

### 5. Risk Assessment
**HIGH** — Both the `.trim()` porcelain-z bug (which triggers on this repo's current working tree) and the `new URL(location)` crash in `classifyOutside` would break real deployments or misclassify exit codes if not addressed in `14-04`.

---

## 14-05

### 1. Summary
Plan `14-05` records the pre-change DNS/HTTP baseline of `sprinkles.marklummus.com` in `.planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md`, routes the `custom-domains.chatgpt.site` CNAME deletion through a blocking `decide` checkpoint (`decide-p14-sprinkles-cname`), and guides Mark through setting up the hostname-based Cloudflare Access application ("Sprinkles"), the per-host Configuration Rule, and the scoped Account API Token + macOS Keychain items before any Worker exists. The security sequencing is rock-solid, **with two MEDIUM issues: a Cloudflare Access policy-vs-application session duration override hazard, and Wave 1 placement blocking Wave 2's autonomous code plans**.

### 2. Strengths
- **True pre-deploy login protection (HOST-04)**: Using a hostname-based self-hosted Access application (`sprinkles.marklummus.com`, path empty) allows the login gate and `Emails` Include rule to be saved and read back *before* any Worker exists, closing the Worker-level Access chicken-and-egg gap (`14-RESEARCH.md:133`).
- **Prevents the One-time PIN policy footgun and secret leakage**: Explicitly forbids the `Login Methods` Include selector (`14-05-PLAN.md:169`), uses trailing `-w` on `security add-generic-password` so secrets never enter shell history (`14-05-PLAN.md:191,194`), verifies Keychain items without `-w` (`14-05-PLAN.md:203`), and keeps Mark's email address and Account ID out of repository files.
- **Respects Mark's List and subagent tool boundaries**: Formats `decide` and `todo` rows in checkpoint returns (`CLAUDE.md:116-146`) rather than assuming `gsd-executor` has `ArtifactData`.

### 3. Concerns
- **[MEDIUM] Cloudflare Access policy-level "Session duration" can silently override the application's 1-month session to 24 hours (violating D-06 and falsifying the policy page)**:
  - **Evidence**: `.planning/notes/2026-11-30-p14-policy-facts.md:42` documents from Cloudflare's official Access cookie specification: *"The cookie's expiry follows the **policy's** session duration if set, else the application's, else 24 hours."* In Cloudflare Zero Trust's current policy builder (reusable policies), creating an Allow policy in step 4 (`14-05-PLAN.md:169`) includes a policy-level Session duration field that frequently defaults to `24 hours` rather than inheriting the application's `1 month` set in step 5 (`14-05-PLAN.md:170`). If left at `24 hours`, `CF_Authorization` expires in 24 hours, breaking D-06 ("An Access session lasts 1 month") and making `PrivacyPage.jsx`'s statement ("keeps you signed in for a month") false.
- **[MEDIUM] Placing `14-05` (`autonomous: false`) in Wave 1 blocks Wave 2 (`14-02` and `14-04`) under GSD wave barriers, contradicting `14-05`'s own concurrency claim**:
  - **Evidence**: `14-05-PLAN.md:5,12` sets `wave: 1` and `autonomous: false`. Its `<objective>` (`14-05-PLAN.md:69`) says *"This plan runs in wave 1, beside the code, so Mark can do it while plans 14-01 to 14-04 build"*, and Task 2's `keep-and-wait` option (`14-05-PLAN.md:133`) states *"plans 14-01 to 14-04 still build and merge, but plan 14-06 cannot start"*. Under GSD's wave execution (`Wave 2 *(blocked on Wave 1 completion)*`), Wave 2 (`14-02` and `14-04`) cannot start until every Wave 1 plan finishes — so pausing on Mark's CNAME decision or Cloudflare dashboard steps in `14-05` halts `14-02` and `14-04` from building!
- **[LOW] `security add-generic-password` in Task 3 Row 2 omits `-U`, failing on retry**:
  - **Evidence**: `14-05-PLAN.md:191,194` runs `security add-generic-password -a "$USER" -s ... -w` without `-U` (unlike `14-06-PLAN.md:213`, which includes `-U`). If Mark re-runs step 4 or 6 to fix a paste mistake, macOS `security` exits non-zero with `The specified item already exists in the keychain` (`setupHint` in `14-04-PLAN.md:98` has the same omission).
- **[LOW] Configuration Rule step 7 assumes `Disable Zaraz` is selectable even if Zaraz was never activated on the zone**:
  - **Evidence**: `14-05-PLAN.md:178,183` requires `Disable Zaraz on` as a pass condition (`14-RESEARCH.md:364` Assumption A9 flags Free-plan Configuration Rule availability). Qualifying `Disable Zaraz on (if shown)` avoids blocking Mark on an inactive product toggle.

### 4. Suggestions
- Move `14-05` from `wave: 1` to `wave: 2` (keeping `depends_on: []`, and `14-06` in `wave: 3` with `depends_on: ["14-02", "14-04", "14-05"]`). That way Wave 1 (`14-01`, `14-03`) runs 100% autonomously, Wave 2 (`14-02`, `14-04`) starts immediately alongside `14-05`, and all four code plans finish even if Mark chooses `keep-and-wait`.
- In `14-05` Task 3 Row 1 steps 4 and 6 (`14-05-PLAN.md:169,173`), explicitly instruct Mark to set/verify `Session duration: 1 month` (or `Same as application session timeout`) **on the policy itself** as well as on the application.
- Add `-U` to both `security add-generic-password` commands in `14-05-PLAN.md:191,194` (and in `14-04-PLAN.md:98`'s `setupHint`).

### 5. Risk Assessment
**LOW-MEDIUM** — No application code is touched and the operational steps are reversible or gated by Mark's explicit CNAME decision, provided policy-level session duration and wave placement are tightened.

---

## 14-06

### 1. Summary
Plan `14-06` copies Mark's dashboard readings into `14-dashboard-readings.md` and `WORKERS_DEV_SUBDOMAIN` in `app/scripts/deploy-checks.mjs`, runs an offline `wrangler deploy --dry-run` check, pauses at a blocking human-action checkpoint for Mark to install `wrangler@4.169.0` (`--no-save`) in the main checkout and run `npm --prefix app run deploy`, confirms the live unauthenticated redirect to `mark-fc5.cloudflareaccess.com`, walks the iPad steps in WebKit (`14-ipad-walk.mjs`), and writes the six end-of-phase Mark's List rows in `14-device-checks.md`. **Its primary risk is a HIGH-severity mid-plan git worktree/main-checkout split at Task 2**, alongside the macOS `PROBE_DIST` `//` path trap in `14-ipad-walk.mjs` and a potential sandbox network-egress block on Task 2's continuation `curl`.

### 2. Strengths
- **Preserves HOST-02 and D-11 end-to-end**: Only Mark runs `npm --prefix app run deploy` in his Terminal, keeping the Keychain token out of agent processes, and `run-p14-narrow-token-and-redeploy` (`14-06-PLAN.md:209-216`) narrows the initial `Workers: Admin` token down to Worker-scoped `Editor` and proves `workers_dev: false` and `preview_urls: false` survive a second deploy (D-08).
- **Verified WebKit Tab walk for iPad check steps**: Testing `14-06-PLAN.md:178`'s exact sequence (`locator.tap()` on the last `li.home__row`'s `.home__standing` followed by `Tab` in Playwright WebKit at `1366x1024`, `hasTouch: true`) against the current build confirms WebKit advances sequentially from `.home__standing` through the row's two action links (`Next version`, `Adapt`) directly onto the new `p.home__foot a` on **Tab press 3** — well inside the plan's `<= 6` bound.
- **Thorough end-of-phase UAT rows**: All six rows in `14-device-checks.md` (`14-06-PLAN.md:186-223`) follow `CLAUDE.md:134-146` (`1. ` numbered lines, `Expect:` lines, `<= 10` steps, no inline `(1) (2)`), including the D-01 removal drill (`check-p14-removal-practice`).

### 3. Concerns
- **[HIGH] Mid-plan worktree-vs-`main` split at Task 2 breaks standard GSD worktree execution and leaves Task 3 committing on a branch behind/diverged from `origin/main`**:
  - **Evidence**: Under `use_worktrees: true`, `14-06` executes inside a linked worktree. Task 1 (`type="tracer"`, `14-06-PLAN.md:83-100`) edits `app/scripts/deploy-checks.mjs` (`WORKERS_DEV_SUBDOMAIN`) and commits it **on `14-06`'s worktree branch**. Immediately at Task 2 (`checkpoint:human-action`, `14-06-PLAN.md:129`), a passive `<precondition>` assumes *"The orchestrator has merged plans 14-01 to 14-06 Task 1 into main and pushed it, so local main equals origin/main in the main checkout"*, and instructs Mark to run `npm --prefix app run deploy` from `/Users/mark/Documents/projects/sprinkles` (`main`). Then Task 3 (`type="auto"`, `14-06-PLAN.md:165-225`) resumes inside `14-06`'s worktree to commit `14-dashboard-readings.md`, `14-device-checks.md`, and `14-ipad-walk.mjs`.
  - **Mechanism**: GSD's `execute-phase` merges worktrees *after a plan finishes*, not mid-plan at a checkpoint, and never automatically runs `git push origin main`. If the orchestrator relays Task 2's prompt as usual, Mark's `npm --prefix app run deploy` in the main checkout will immediately fail `GATE FAIL recorded` (Task 1 still in the worktree) or `GATE FAIL origin` (local `main` ahead of `origin/main`). And if the orchestrator *does* manually merge Task 1 to `main` and push mid-plan, Task 3 resumes in the worktree to create further commits (`14-ipad-walk.mjs` is also pre-deploy testable!) requiring a second manual merge.
- **[HIGH] Unnormalized `PROBE_DIST` in `14-ipad-walk.mjs` will get `404 Not found` on macOS if `path.resolve()` is omitted**:
  - **Evidence**: `14-06-PLAN.md:176,227` runs `S="${TMPDIR:-/tmp}/sprinkles-14" ... PROBE_DIST="$S/dist-14-06" node "$P/14-ipad-walk.mjs"`. Just like `14-02`, macOS `$TMPDIR`'s trailing `/` creates `//` in `PROBE_DIST`, causing `08-walk-server.mjs:48` (`!filePath.startsWith(root)`) to answer `404 Not found` on `/` unless `path.resolve(process.env.PROBE_DIST)` is used. Also ensure `14-ipad-walk.mjs` waits for `!document.querySelector('.app-boot')` and `li.home__row` before calling `locator.tap()`.
- **[MEDIUM] Continuation subagent sandbox may block Task 2's automated `curl` to `https://sprinkles.marklummus.com/`**:
  - **Evidence**: `14-RESEARCH.md:380` notes that sandbox network egress blocked `*.workers.dev` (`curl` returned nothing). Once `sprinkles.marklummus.com` points at Cloudflare's proxied Worker edge, if the continuation agent runs under sandbox egress restrictions, `14-06-PLAN.md:156`'s `<verification>` (`curl -s ... https://sprinkles.marklummus.com/`) will return `000 ` and fail Task 2 even when Mark's pasted Terminal output already shows `OUTSIDE PASS https://sprinkles.marklummus.com/ 302 -> mark-fc5.cloudflareaccess.com` and `DEPLOY PASS`.
- **[LOW] Task 2 step 1 (`npm install --no-save wrangler@4.169.0` in main checkout) omits `--ignore-scripts`**:
  - **Evidence**: `14-03-PLAN.md:139,204,235` (`T-14-SC`) explicitly specifies `--ignore-scripts` and *"Install scripts are not approved"*, whereas `14-06-PLAN.md:138` omits `--ignore-scripts` on Mark's main-checkout install command.
- **[LOW] `check-p14-mac-sign-in` step 4 (`none to ... a /cdn-cgi/ path`) risks a false positive on Cloudflare Access's own `/cdn-cgi/access/...` endpoints**:
  - **Evidence**: `14-06-PLAN.md:191` tells Mark: *"every request goes to sprinkles.marklummus.com, none to cloudflareinsights.com or a `/cdn-cgi/` path"*. Cloudflare Access serves its own first-party auth callback and session endpoints under `/cdn-cgi/access/...` on `sprinkles.marklummus.com`. Meanwhile, the prohibited zone injections (`14-RESEARCH.md:281`) are `/cdn-cgi/rum`, `/cdn-cgi/challenge-platform`, and `/cdn-cgi/scripts/.../email-decode.min.js`.

### 4. Suggestions
- Eliminate the mid-plan worktree merge trap by splitting `14-06` into two small plans (e.g., `14-06` autonomous Wave 3: record `WORKERS_DEV_SUBDOMAIN`, build `14-ipad-walk.mjs`, run the `wrangler deploy --dry-run` + WebKit walk so GSD merges all `app/` commits cleanly to `main`; then `14-07` Wave 4: orchestrator pushes `origin/main`, Mark runs `npm install --no-save --ignore-scripts wrangler@4.169.0` and `npm --prefix app run deploy`, and `14-device-checks.md` + post-deploy readings are recorded) — **or**, if kept as one plan, move `14-ipad-walk.mjs` into Task 1 and put explicit orchestrator merge + `git push origin main` commands inside Task 2's checkpoint instructions rather than a passive `<precondition>`.
- Require `path.resolve(process.env.PROBE_DIST)` in `14-ipad-walk.mjs` and `S="${TMPDIR%/}/sprinkles-14"` in `14-06-PLAN.md:227`.
- Add a fallback in `14-06` Task 2 `<verification>` (`14-06-PLAN.md:156`): if `curl` inside the sandbox exits `28`/`7`/`000` (egress blocked), verify Mark's pasted resume output contains `OUTSIDE PASS https://sprinkles.marklummus.com/` `-> mark-fc5.cloudflareaccess.com` and `DEPLOY PASS`.
- Add `--ignore-scripts` to `npm install --no-save --ignore-scripts wrangler@4.169.0` (`14-06-PLAN.md:138`), and clarify `check-p14-mac-sign-in` step 4 (`14-06-PLAN.md:191`) to name `/cdn-cgi/rum`, `/cdn-cgi/challenge-platform`, and `email-decode` (noting `/cdn-cgi/access/` is Access's own sign-in).

### 5. Risk Assessment
**MEDIUM-HIGH** — The mid-plan worktree/main-checkout merge split at Task 2 and the `08-walk-server.mjs` `PROBE_DIST` path normalization issue are high-likelihood execution blockers unless tightened before Wave 3 runs.

---

## Cross-Plan & Overall Phase Assessment

### Requirement Coverage (`HOST-01`..`HOST-05`, `SIGN-01`, `POLICY-01`, `POLICY-02`)
Every Phase 14 requirement in `.planning/REQUIREMENTS.md:14-19,22,63-64` and all five roadmap Success Criteria are covered end-to-end across the six plans, with zero scope creep into Phase 15 (PWA/offline) or Phase 16 (D1/D16/`SIGN-02` JWT verification). File ownership across parallel waves has zero merge conflicts (`app/package.json` is modified in Wave 1 `14-03` and then sequentially in Wave 2 `14-04`).

### Top Must-Fix Issues Before Execution
1. **`14-03` (`app/tests/hosting-repo.test.js` vs `app/src/ui/FoldRow.jsx:25`)**: Narrow the `import.meta.env` source ban to `VITE_` (matching `14-RESEARCH.md:392`) so `FoldRow.jsx:25` (`import.meta.env?.DEV`) does not immediately fail the suite.
2. **`14-04` (`git status --porcelain=v1 -z` + `.trim()`, and `classifyOutside` `new URL(location)`)**: Do not `.trim()` `porcelain=v1 -z` output (which strips the leading `' '` on `" M .impeccable/config.json"` in this repo today), guard `new URL(location, requestUrl)` with `try/catch` + `protocol === 'https:'`, and prevent `VERSIONS` from turning a `wrangler deploy` failure (exit `1`) into a false exposure alarm (exit `2`).
3. **`14-01` (`Still` `tag` mismatch in `13-board-check.mjs:206-209,418-420`)**: Drop `" · approved 2026-11-30"` from the three `Still` `tag` props so they match the board's first text node (`"Steps, each led by its name"`, `"Steps without a lead"`, `"At rest"`).
4. **`14-02` & `14-06` (`path.resolve(process.env.PROBE_DIST)` for `08-walk-server.mjs:48`)**: Normalize `PROBE_DIST` in both `14-policy-conform.mjs` and `14-ipad-walk.mjs` so macOS `$TMPDIR`'s trailing slash never triggers `404 Not found`.
5. **`14-05` & `14-06` (Wave placement, Access policy session duration, and Task 2 worktree merge)**: Move `14-05` to Wave 2 so autonomous code plans `14-01`–`14-04` never stall on dashboard checkpoints; verify policy-level `1 month` session duration in Access (`.planning/notes/2026-11-30-p14-policy-facts.md:42`); and separate `14-06`'s pre-deploy `app/` commit from Mark's main-checkout `deploy` run so GSD's worktree merge and `git push origin main` happen cleanly between plans rather than mid-plan.

---

## Consensus Summary

Both reviewers read the repository and cited `file:line` evidence; neither carries a discount marker. Codex rated 14-03, 14-04 and 14-06 HIGH risk; OpenCode rated 14-04 HIGH and 14-06 MEDIUM-HIGH. Orchestrator spot-checks against source on 2026-12-01 are noted as (checked) where a claim was confirmed.

### Agreed Strengths

- The Worker-first routing with no SPA fallback, tested against real workerd, closes the missing-asset-returns-HTML pitfall (14-03).
- Token handling in the deploy command: read late, passed only in wrangler's child environment, never in argv, with a sentinel test (14-04).
- Access set up as a hostname application with the Emails selector and an explicit ban on the Login Methods selector, read back before any Worker exists (14-05).
- The /components nine-heading specimen stays as a layout specimen; the eight-section policy lives at /privacy (14-01).
- The Home foot link sits after the loading/body expression, so every Home state carries it without touching HomeBody's tests (14-02).

### Agreed Concerns

1. **Missing-file routing in the Worker has holes (14-03).** Both found that the extension test sends `/assets/gone.js/` (trailing slash) and extensionless paths under `/assets/` to index.html. Codex adds a HIGH: imported records may carry dotted ids, since `validateVersion` accepts any non-empty string (`app/src/store/transfer.js:577`, checked), so `/notebook/<recipe>/imported.v1` reloads as a 404. Both suggest always returning 404 under `/assets/` and `/fonts/` and testing encoded and trailing-slash paths.
2. **The Access session length must be read on the policy, not only the application (14-05).** Cloudflare's policy duration overrides the application's; a 24-hour policy default would make the policy page's "a month" false. Both suggest reading back the policy's effective duration.
3. **The version-address step after deploy is fragile (14-04).** Codex: `wrangler versions list` returns only the ten most recent versions, and a parse failure exits before the outside checks run. OpenCode: after a failed `wrangler deploy` the versions call also fails and turns exit 1 into a false exposure alarm (exit 2). Both want the known-address checks to run regardless and the failure kinds kept apart.
4. **The outside check can pass on the wrong evidence (14-04).** Codex: a Cloudflare challenge 403 or a timeout counts as "not public" (HIGH). OpenCode: `new URL(location)` throws on a missing or relative Location, and an `http` redirect to plain http on the same host passes (HIGH). Both want redirects parsed safely and inconclusive responses treated as failures.
5. **Device and sign-in requirements stay unproven until Mark's rows pass (14-06).** Codex notes the rows are written, not passed; OpenCode notes the continuation agent's own curl may be blocked by the sandbox and should fall back to Mark's pasted output.

### Single-reviewer findings worth acting on

- **OpenCode HIGH, 14-03 (checked):** the repo scan bans `import.meta.env` under app/src, but `app/src/ui/FoldRow.jsx:25` reads `import.meta.env?.DEV`. The test fails on arrival. Narrow the ban to `VITE_` reads, as research intended.
- **OpenCode HIGH, 14-01 (checked):** the board engine reads only the first text node of a board tag (`13-board-check.mjs:207`), which gives "At rest", "Steps, each led by its name" and "Steps without a lead". The plan's Still tags add " · approved 2026-11-30", so the tag comparison fails on all three cells.
- **OpenCode HIGH, 14-04:** the research pattern trims every `execFileSync` result (`14-RESEARCH.md:284`). Trimmed porcelain output loses the leading space of " M .impeccable/config.json", so the clean gate reads `impeccable/config.json` and refuses on today's tree. The plan's tests only use untracked files, which never start with a space.
- **OpenCode HIGH, 14-06:** Task 2 assumes the orchestrator merged and pushed Task 1 mid-plan, but GSD merges a worktree only after a plan finishes. Split the plan, or make the merge and push explicit steps of the checkpoint.
- **Codex HIGH, 14-06:** the first-deploy exposure window is detected after the fact, not prevented. Prove the creation order with the pinned wrangler, or publish a harmless Worker first.
- **Codex MEDIUM, 14-02:** the conformance text compare includes the board's `aside.lb-margin` notes, so a correct page fails. Compare text from a clone with the notes removed.
- **Codex MEDIUM, 14-04:** source and `app/dist` can change between the gates and the upload; no deploy lock.
- **OpenCode MEDIUM, 14-05:** 14-05 is `autonomous: false` in wave 1, so a pause on Mark's CNAME decision holds wave 2 (14-02, 14-04). Moving it to wave 2 lets all the code plans finish first.
- **OpenCode MEDIUM, 14-02:** the Home bottom-gutter check compares the foot to `div.home` (0px) instead of `div.list-page` (48px).
- **OpenCode, 14-02 and 14-06 (partly mitigated):** a `PROBE_DIST` with a doubled slash from macOS `$TMPDIR` makes `08-walk-server.mjs` answer 404. The 13-board-check analog the plans copy already calls `path.resolve`, so this is a reminder, not a defect.
- **LOW items:** add `-U` to the `security add-generic-password` commands; add `--ignore-scripts` to Mark's `--no-save` wrangler install; name `/cdn-cgi/rum`, `/cdn-cgi/challenge-platform` and `email-decode` in the Mac check instead of all of `/cdn-cgi/` (Access uses `/cdn-cgi/access/`); include the iPhone in the removal practice; assign the plus-tag, other-domain and empty-input sign-in cases to a row.

### Divergent Views

- **14-05 risk:** Codex MEDIUM (verification promises exceed the written checks); OpenCode LOW-MEDIUM.
- **14-02 risk:** Codex MEDIUM (the annotation text compare); OpenCode LOW-MEDIUM (path and gutter). They found different defects in the same harness.
- **14-01 risk:** Codex LOW, having missed the tag mismatch; OpenCode MEDIUM.
