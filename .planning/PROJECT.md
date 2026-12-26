# Sprinkles

## What This Is

Sprinkles is a recipe app for home ice cream makers who want to create better recipes, repeat successful batches, and understand what to change when a result disappoints them. It connects what was planned (the recipe), what was actually done (the batch), and how the result was experienced (observations), so each attempt can inform the next. Mark is the first user and is inside the target persona.

Product truth lives in `product-requirements/` (read `README.md` first). This file is GSD's delivery record: it points at that packet and records delivery state, milestone scope, and implementation decisions. It is not a second product definition.

## Core Value

Make something you like, understand how it turned out, and know what to keep or change next time. If everything else fails, a maker must still be able to develop a recipe, make it from a printed sheet, and get back a record of what happened that the next version can cite.

## Current State

Shipped v2.0 Recipe creation (2026-11-28): a maker creates a recipe from scratch in the Notebook and makes it from a printed sheet. The Notebook starts a recipe from a name; the creation editor authors its description, Version name, Before you start, rows from the 112-entry reviewed library with live balance figures, Instructions steps and the rows each uses, a style and its target bands, and up to two scales and two problems of the recipe's own. Save writes the recipe and its first version in one transaction; the first version stays editable until it has a batch or a child version; the bench sheet prints with a stored Sheet code. A batch snapshots the recipe's own scales and problems, which the record pen, the reading and the printed log show, and a created recipe survives export and import. Below 724 wide the desk's jobs are left out. Checked by Mark on the iPad and on paper. Milestone audit: tech_debt, 33/33 requirements, 8/8 flows, 4708 tests green (`.planning/milestones/v2.0-MILESTONE-AUDIT.md`). About 28,400 lines of app source, 64,200 of tests and 8,900 of CSS.

## Current Milestone: v2.1 Central storage and hosting on Cloudflare

**Goal:** One Sprinkles at one address, with one set of data across the Mac, iPad and iPhone, that still works with no connection.

**Target features:**
- The app is hosted on Cloudflare at a fixed address, built from `main`, so there is always one place to find it (Mark, 2026-11-28: "we can run whatever on the device, but we must start somewhere").
- A login guards the hosted app. One maker (Mark) this milestone, built so invited people can be added later.
- Cloudflare holds the central store (Mark's existing account, the free tier). Each device keeps its own copy and works fully offline; changes sync when the connection returns.
- The central store starts fresh from the seed. Nothing is carried over from the three devices' current data; Export stays available for a copy first.
- A written privacy and network policy, which TRUST-01 requires before the app uses a network.
- D16 (storage and synchronization) is settled in the decision register to match.

**Open, Mark decides after research:** what happens when two devices change the same thing while offline (keep both and say so, or the latest save wins).

**Not in this milestone (Mark, 2026-11-28):** phone work, the engineering safety nets, shared controls that own their look, and the fixes from the 2026-11-28 design critique. Those go through quick tasks or a later milestone.

## Next Milestone Goals

Candidates Mark has named for after v2.1, none of them decided:

- Phone work, deferred until central storage exists (Mark, 2026-11-27); v2.1 builds that storage and leaves the phone work itself for later.
- Shared controls that own their look: each control type as a component with Sheet or App as its only switch, so a control's look no longer depends on where it sits (Mark, 2026-11-28). Sid inventories the controls first. Phase 13 built the library for pages new in v2.1; moving the existing destinations onto it is what remains (COMP-04 kept them as they were).
- Carried from "Out of v2.0" (Mark, 2026-10-16): structure edits on later versions, Show changes for dropped, added and moved steps, batches recording changed structure, the storage upgrade path, and import hardening. Decide before library editing: `importAll` replaces a local library entry with the imported one without asking.
- Engineering safety nets surveyed on 2026-11-28 and not yet decided: CI on push, a linter, an error boundary, a committed end-to-end suite.

## Requirements

### Validated

- ✓ Review the churned olive oil recipe (50 g oil, 800 g) inside Sprinkles: twelve rows, method, authored notes, six balance figures against their bands with the basis stated, estimated data flagged at row and figure — REC1-01, FORM1-01, FORM1-02 — Phase 1
- ✓ Review the first-batch notes inside Sprinkles alongside the churned recipe: the 2 Aug batch seeded as a record with its as-made column, struck and changed method steps, churn measurements, and tasting marks — BATCH-01, OBS-01 — Phase 2
- ✓ Record the first batch as an actual attempt against that recipe state: as-made deviations in a pen layer, a snapshot of the version's rows and coefficients taken once and proven not to move, blank kept distinct from zero, unknown written as a word, tastings and amendments as separate records, a way in and a way out of the pen layer — BATCH-01, BATCH-02, OBS-01 — Phase 2
- ✓ Develop the next version from the churned one: the pen opens on any version (grams, allocation, remove/restore per row and step, step text and targets, headnote, notes), every change shows the old value struck beside the new, the six figures and four derived advisories answer live with their basis stated, a save lands on the child's own URL naming its parent and the batch that motivated it, the churned version and its batch are untouched, and show-changes lays the comparison back on the page — REC1-02, REC1-03, REC1-04, REC1-05, FORM1-03, FORM2-01, FORM2-02 — Phase 3
- ✓ Explore adjustments with before/after balance figures, stated assumptions, and no promise of success — FORM-01, FORM-02 — Phase 3
- ✓ Preserve the churned version and the new version as distinct, with lineage; editing the new one never rewrites the old batch — REC-01, BATCH-02 — Phase 3
- ✓ Prepare the next version for making through a printed bench sheet: formula pages laid by measurement, blank two-sided batch and tasting logs, a short code that finds the same version again, kept drafts — PRINT-01 to PRINT-05 — Phase 4 (v1)
- ✓ Critical flows usable and recoverable: keyboard access on the iPad, labels, entered data surviving a closed tab — UX1-01 to UX1-03 — Phase 4 (v1)
- ✓ The ingredient library as a store behind the repository seam (database version 9, seeded on an empty database, carried by export and import in one transaction each), rows still copying their coefficients — LIB-01 to LIB-03 — Phase 6 (v1.1)
- ✓ `RecipePage.jsx` split so creating and editing can share one editor: pure helpers in `domain/`, the pen's changes as pure operations behind `usePenDraft`, recording and tasting behind `useRecordDraft`, `RecipePage` left as the route shell, the maker seeing no change (94-snapshot WebKit walk matches) — EDIT-01 to EDIT-04 — Phase 5 (v1.1)
- ✓ Framework-free creation primitives: `createRecipe` (recipe plus root version, no store), `nextStepKey` (never reuses a key), `rowFromLibraryRecord` (embeds a `structuredClone` of the entry) — MAKE-01 to MAKE-03 — Phase 7 (v1.1)

- ✓ `RecipePage` split along its jobs with no visible change — EDIT-05, EDIT-06 — Phase 8
- ✓ The creation editor without Save: a recipe started from the Notebook with only a name (same names allowed, with a warning), authored against live figures (rows from the library picker, Version name, one description, Before you start, its own scales and problems, a style menu filling the bands and the serving temperature), kept as a `create` draft that survives a closed tab and offers Resume, refused Import while kept, and Cancel leaving no record — MAKE-04, MAKE-05, MAKE-06, MAKE-08, MAKE-09, MAKE-11 — Phase 10
- ✓ The reviewed ingredient library (111 entries, with provenance and six nullable per-ingredient coefficients) reaches every profile through the one-way reset at database version 10; a recipe's own scale definitions carry their kind into the batches made from it; the read-only Ingredients place (search by name and category, open entry with Basis and Source) and the Notebook place listing the recipes — LIB-04 to LIB-09, CODE-01, TASTE-03, PLACE-01, PLACE-02 — Phase 9
- ✓ A created recipe saves and prints: Instructions steps authored with the rows each uses and their portions; steps and rows added, removed and reordered with Move up and Move down (stored step numbers and row ids never change); Save writes the recipe and its first version in one transaction; the first version stays editable through Edit until it has a batch or a child version; the bench sheet prints with a stored Sheet code that survives edits — MAKE-07, MAKE-10, MAKE-12, STRUCT-01 to STRUCT-04 — Phase 11

- ✓ A created recipe's whole loop: the record pen, the reading and the printed log show a recipe's own scales (each in its kind) and problems from the batch's snapshot; a created recipe round-trips through print, batch, export and import with the same Sheet code and figures; the printed logs start clear of a clipboard; below 724 the desk's jobs are left out and kept work says so; the creation editor's step controls stand in two groups; creation checked on the iPad from the production build — TASTE-04, PROOF-01, PROOF-02, LOG-01, PHONE-01, STRUCT-05 — Phase 12 (v2.0)
- ✓ The component library: every control a page new in v2.1 needs exists once under `app/src/ui/library/`, owns its look and takes Sheet or App as its only switch, and is shown in all its states on `/components` (checked against the sketch 018 boards); a scan test stops a new page from using a raw control; every existing destination looks and works as it did. Tab walk and touch checked on the iPad — COMP-01 to COMP-04 — Phase 13 (v2.1)
- ✓ The hosted address behind the login: Sprinkles opens at `sprinkles.marklummus.com` on the Mac, the iPad and the iPhone, served by one Worker with static assets built from `main` and deployed by one gated command; Cloudflare Access lets in only Mark's email by one-time code; every app route reloads to itself and a missing file is a 404; workers.dev and version addresses are closed; the privacy and network policy is readable at `/privacy` and the page loads nothing third-party or injected. Checked by Mark on all three devices — HOST-01 to HOST-05, SIGN-01, POLICY-01, POLICY-02 — Phase 14 (v2.1). The address moved to `sprinkl.es` in Phase 14.1, behind the same login, with a deploy token that has no right on marklummus.com; the first address is retired with no redirect
- ✓ Sprinkles opens with no connection: after one visit every app route opens from a cold start offline on the Mac and the iPad, in a Safari tab and in the Home Screen app; a new build is offered by an Update button in the bar and never reloads under the maker, writing every kept draft first; the app asks to keep its storage and says on the policy page whether that was granted, with Home Screen advice in an iPad Safari tab; the login still completes with the worker installed. Checked by Mark on the Mac and the iPad; the iPhone half is deferred with phone work, and the Update check across a real deploy waits for the next changed build (it passed on the spike host) — OFFL-01 to OFFL-03 — Phase 15 (v2.1)
- ✓ Changes travel between the devices: a save made with or without a connection is kept, sent to the central store and shown on the other device at its next sync; the bar always says the sync state in words and VoiceOver says it on the iPad; different parts of one batch both land, and for the same part the last save to reach the store wins with the other kept as a copy under To look at; a change that arrives waits behind an open pen or a kept draft and says so; one bad record is set aside and the rest goes through; a run-out sign-in reads Sign in again. Checked by Mark on the Mac and the iPad, with some checks run in the iPad simulator or Mac Safari and accepted by Mark. Accepted exception: a tasting edited and undone while it is being sent can hide the other device's churn notes until that batch next changes (deferred) — STORE-01, SYNC-03 to SYNC-08, CLASH-01 to CLASH-03, SIGN-04 — Phase 17 (v2.1)

### Active

v2.1 Central storage and hosting on Cloudflare (see Current Milestone). The requirements with their ids are in `.planning/REQUIREMENTS.md` once defined:

- [ ] The app is hosted on Cloudflare at a fixed address, behind a login for one maker (built in Phase 14; at `sprinkl.es` since Phase 14.1, the first address retired with no redirect)
- [ ] Cloudflare holds the central store; each device works fully offline and syncs when it can (built in Phases 16 and 17; Phase 18 proves the whole loop on Mark's devices)
- [ ] The central store starts fresh from the seed
- [ ] A written privacy and network policy (TRUST-01), and D16 settled in the decision register

### Out of Scope

Boundaries come from the accepted decisions; reasons are recorded so they are not re-added by drift.

- Social feed, community posting, shopping/marketplace, commercial operations, direct hardware control — excluded by the product brief.
- Customer-facing troubleshooting intake or onboarding flow for other people's failed batches — D02 makes external-recipe troubleshooting a discovery/evaluation workflow, not a product entry point.
- URL and file import — D03 assigns them to a later milestone; formats and placement open.
- Photo import — D03 requires discovery first; the olive oil printout does not commit it.
- Automated diagnosis as a prerequisite for milestone 1 — D14 says Mark interprets the notes and chooses adjustments; DIAG-01/DIAG-02 are later scope.
- Storage/synchronization architecture and provider selection — D16 settled the architecture and provider in Phase 16 (see the register's D16).
- General-purpose pasted-text import (IMP-01–IMP-03) — accepted as the first import channel under D03, but not required to develop the olive oil recipe; it is later-milestone scope unless phase discussion shows otherwise.
- QR-code identity/archive resolution and the print-log "did you churn it?" nudge — designed in prior work and present in the old-sprinkles slice as unresolved codes; neither is in D14's outcome and both depend on D16's central store. Design evidence only until a decision promotes them.
- Live AI/LLM features — TRUST-01 requires a data-transfer, retention, and credential policy first; no external model calls in milestone 1.
- Final labels for stars/ratings, Optimize, Scale, Template — D12 leaves them open until design testing; do not fix them in code.
- New visual identity — D13 preserves existing branding as incumbent evidence and requires confirmation before expansion or replacement.

## Context

**Authority.** D01–D16 are accepted (2026-09-05) in `product-requirements/03-decision-register.md`. The brief (01), requirements (04), domain and language guide (05), and framework handoffs (07) are the default reading set. Research references are on demand only. Archived historical documents outside this repo are evidence, not instructions.

**Frameworks.** GSD 1.12.0 (`@opengsd/gsd-core`, verified) owns delivery planning and status. Impeccable 4.1.1 (skill at `~/.claude/skills/impeccable`; v4.2.0 available) owns design context and surface briefs; it has not been initialized in this repo yet (no `PRODUCT.md`, no `DESIGN.md`). Both were verified on 2026-09-05. Scope changes go to the decision register first, then to framework records.

**Inspected assets (2026-09-05).** All user-supplied; none copied into this repo yet.

| Asset | Location | What it is |
|---|---|---|
| Balance engine prototype | `~/Downloads/balance_engine.py` | Python; mass-weighted PAC/POD/fat/MSNF/solids, Leighton freezing curve, gelato target bands, Mullan known-answer check |
| Seed ingredient database | `~/Downloads/sprinkles-ingredient-seed-db.json` + `.md` | 103 rows, per-100g as-is basis, sources and notes; 58 science rows, 45 imported from Ice Ed |
| Ice Ed ingredient export | `~/Downloads/ingredients.json` | Name-keyed per-gram fractions; the legacy app's live library |
| Structured recipe format | `~/Downloads/recipe-Mexican Chocolate v4.json` | Ice Ed export, SchemaVersion 2: recipe rows plus embedded ingredient coefficients |
| Olive oil recipe (churned version) | `~/Downloads/olive-oil-ice-cream-800g_1.md` | Markdown: formula, balance, jar fill, master blend, 10-step process, carried-forward notes, blank batch log |
| First-batch notes | `~/Downloads/IMG_2485–2489.HEIC` | Photos of the annotated printout and filled batch log |
| Review/print prototype and implementation | `~/Documents/projects/old-sprinkles/src`, `/scripts` | React + Vite vertical slice: the olive oil recipe hardcoded, JS balance engine verified 13/13 against the sheet, advisories, method, two-page bench sheet with Code A/B QR geometry. Not to be built on; reference for clarification only |
| Structured olive oil data | `old-sprinkles/src/data/olive-oil.js`, `library.js` | Transcription of the churned sheet with targets, equipment profile, 10 method steps, and a 12-ingredient library with per-field basis. Approved for reuse as data |
| Prior design records | `old-sprinkles/PRODUCT.md`, `DESIGN.md`, `.impeccable/` | Impeccable product record, "The Cupping Form" visual world, four surface briefs. Evidence for Impeccable init, not authority |
| Stack/storage decision history | `~/Downloads/claude_sprinkles-stack-storage-decision-history.md` | Directional only per Mark. Records local-only → Drive sync → Supabase arcs and why each moved |
| Print/batch/QR decision history | `~/Downloads/claude_sprinkles-print-batch-qr-decision-history.md` | Directional only. Print log plus create-on-return, two-code sheet, signed outcome scales |
| Churn-log binder audit | `Ice Cream Log Pages/` | 29 photographed Ice Ed sheets; 15/29 have a verdict. Primary evidence |
| Design explorations | `design-explorations/` | 26 JSX mockups. Design evidence, not approved features |

**Ice Ed.** Mark's existing web app implements some of this functionality and produced the binder printouts. Sprinkles is not built on its codebase; it can be consulted for clarification.

**Working case facts (from the sheet and photos, unconfirmed transcription).** Churned 2 Aug 2026; oil bottle opened 24 Jul. As made: whole milk 383 g (120 + 263), heavy cream 241 g, oil 45 g, lecithin step struck out, emulsify 60 s, 15 min pre-chill. Come-up about 20 min, draw at −6 °C, overrun not measured, "soft, not greasy," full churn 30 min. Tasting at −12 °C: oil character 4.5, bitterness 5, sweetness 4; meltdown 3 g at 20 min. These are batch facts for Mark to confirm during phase discussion, not requirements.

**Known data hazards.** The three ingredient datasets carry different coefficients for the same ingredient (dextrose PAC 174.8 as-is monohydrate in the seed DB versus 190 in the slice; salt 586 versus 580). Prior evidence shows coefficient drift silently corrupted historical batches. Whatever dataset is chosen, a batch must snapshot the coefficients it was computed with (D04, D09, ING-01).

**Old-sprinkles conflicts with the accepted register.** Its `CLAUDE.md` and `PRODUCT.md` state storage was "resolved 22 Aug 2026" as hosted Postgres with one account; accepted D16 (2026-09-05) keeps storage open and governs. Its surface briefs fix four outcome axes; accepted D12 leaves rating and label choices open. Its brand section says none of the prior branding is binding; accepted D13 says existing branding is incumbent evidence to confirm. None of these are resolved here. D16, which kept storage open when this was written, is now settled.

**Repo state.** Phase 1 shipped the `app/` workspace (React 19 + Vite 8 + JSX, react-router 8, idb 8, Vitest 5) with the recipe read surface, the framework-free balance module, and the provisional IndexedDB store behind a repository seam. Both CLAUDE.md files describe it. Phase 2 added the batch record: a `batches` object store (schema v2) behind the same seam, framework-free `domain/batch.js` and `domain/axes.js`, the pen layer on the recipe page (as-made column, per-step strike and changed line, churn section, tastings with marks, amendment), batch URLs, and store files at `schemaVersion` 2. Phase 3 added the plan's pen: the version record gained lineage fields, per-row/step removed flags, step `uses` lists and inherited-note markers via a one-time IndexedDB upgrade (database version 3, store files at `schemaVersion` 3 with older files lifted on import); framework-free `domain/lineage.js`, `diff.js`, `uses.js`, `stepNumbers.js` and `advisories.js`; the save ceremony in the headnote, the lineage line with a `?changes` show-changes toggle, the version strip, and the four derived advisories in the margin. Twelve plans, of which seven closed UAT gaps.

## Constraints

- **Product authority**: The decision register governs; Mark approves scope and design. Neither framework may resolve an open decision by running first.
- **Tech stack (ratified)**: React with JSX, bundled by Vite, tested with Vitest, as recorded in `CLAUDE.md` — ratified in Phase 1 on real code. TypeScript is not adopted. Domain math lives in framework-free modules.
- **Persistence (settled, D16)**: Each device keeps a full copy behind the repository seam, and one central copy per signed-in maker sits in a Cloudflare D1 database behind a Worker and the Cloudflare login.
- **Ingredient data**: The seed dataset began as the old-sprinkles transcription (Phase 1, D-01); since v2.0 it is the reviewed library of 112 entries with provenance, and every seed dataset is rows in a store table. Versions embed a copy of their rows' coefficients; batches snapshot them regardless.
- **Codebase mapping**: No map exists beyond `.planning/codebase/CONVENTIONS.md`; whether to make one is Mark's choice.
- **Privacy**: No external model calls or network import without a stated policy (TRUST-01, IMP-01).
- **Design**: Impeccable owns design decisions and design QA; GSD phases consume approved surface briefs. Existing mockups and the old-sprinkles visual world are evidence until Mark confirms their authority (D13).
- **Language**: Familiar words by default, technical depth available (D11); open labels stay open (D12).
- **Working agreement**: Small reviewable steps; surface structural choices (routing, state, testing framework) rather than assuming them.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| D01–D16 accepted as recorded in `product-requirements/03-decision-register.md` | Product direction settled by Mark on 2026-09-05; not reopened here | ✓ Good |
| Initialize with `gsd-new-project`, packet as discovery input | Keeps human gates on requirements and roadmap; avoids copying every draft criterion into scope | — Pending |
| Stack React + Vite + JSX, provisional through Phase 1 | All inspected code points this way; ratify on real code rather than on mockups | ✓ Good — ratified Phase 1; Vitest chosen as the test runner |
| Milestone 1 persistence: provisional local store behind a repository seam | Preserves versions without settling D16; backend swappable later | ✓ Good — idb over IndexedDB behind `createRepository`, grep-enforced (Phase 1); the local store was kept as each device's copy and D16 settled in Phase 16 |
| Reuse the old-sprinkles transcribed olive oil data (not its code) | Verified transcription of the churned sheet; rebuilding it adds nothing | ✓ Good — all nine printed-sheet figures reproduced within tolerance (Phase 1) |
| Ingredient seed dataset decided during phase planning | Three candidates disagree on coefficients; the data model should be designed first | ✓ Good — old-sprinkles transcription chosen (dextrose PAC 190, salt PAC 580), Phase 1 |
| Codebase map deferred until real code exists | Mockups are design evidence, not implementation | — Pending (real code now exists; map when useful) |
| GSD owns delivery; Impeccable owns design; register owns product | Per packet handoff rules | — Pending |
| Brand: only the name "Sprinkles" is binding; the Cupping Form world and cone/scoop mockups are incumbent evidence for Impeccable to preserve, expand, or replace with Mark's approval | D13 confirmation, 2026-09-05 | — Pending |
| Operating context: desktop formulates, paper works the kitchen, phone transcribes | Binder evidence; confirmed 2026-09-05 | — Pending |
| Version-embedded ingredient rows are the identity model; a shared library is a source copied at authoring time, never a render-time authority | Coefficient drift silently corrupted historical batches; a stored version's figures must not move when the library changes (D04, D09) | ✓ Good — invariant proven by test, Phase 1 |
| No third-party origins: system font stacks, no fetched assets, no network API under `app/src` | TRUST-01/IMP-01 with the fewest moving parts; verified by grep gates and the Phase 1 security review | ✓ Good — Phase 1 |
| Colour never carries status; deviation, estimated data, and contributor marks are text, outline, and weight | The Formulation Cookbook direction contract; a reader who cannot perceive colour loses nothing | ✓ Good — confirmed in Phase 1 UAT |
| Accessibility standard left undecided in the product record; UX1-01 still tests AA text contrast for milestone 1 | Mark declined to fix the standard yet; requirement was approved separately | ⚠️ Revisit |
| A batch snapshots the version's rows and coefficients once, by `structuredClone` in `createBatch`, and never retakes it; amendment and tasting are separate functions that never touch the snapshot | Coefficient drift corrupted historical batches; a correction must not silently re-snapshot (D04, D09, BATCH-02) | ✓ Good — proven by identity tests, Phase 2 |
| Blank is the absence of a key and a written `0` is a value; a blank measured field reads the word `unknown` and is never filled from the plan | The binder audit's finding: silence must stay legible as silence, and a record that reported the plan as a measurement would be false | ✓ Good — Phase 2 |
| Tastings are recorded only against an already-saved batch, never in the churn-recording session | Keeps the churn record and the later tasting as distinct events with their own dates | ✓ Good — Phase 2 |
| Cancel discards an unsaved draft with no confirmation dialog; the native leave-warning fires only while a draft is dirty | The brief forbids an invented dialog (D-24); draft persistence is Phase 4 UX1-02 | ✓ Good — confirmed in Phase 2 UAT |
| Store export writes `schemaVersion` 2; a v1 file still imports as a store with no batches, and a v1 file carrying batches is refused as malformed | Old exports keep working; a file that lies about its version is not trusted | ✓ Good — Phase 2 |
| `Save batch` weight and placement remain open against Impeccable; no button token was invented in Phase 2 | Design decisions belong to Impeccable, not to a gap-closure plan | ⚠️ Revisit — design debt (UAT G-02-4 half, UI review) |
| One pen at a time: developing, recording, amending and writing a tasting are all pens; every other opener, the version strip, the batch list and the lineage links disable with the reason in words, and no dialog or router blocker is built (D-UAT-1, D-UAT-2) | D-10 grants two mechanisms for unsaved ink and a modal is not one; a route-keyed page is the backstop so a pen can never follow the maker to another version | ✓ Good — Phase 3 |
| A step's stored number `n` is immutable identity; display numbers are derived (live steps renumber 1, 2, 3; a removed step's number is empty in the pen and struck in show-changes) (D-UAT-4, D-UAT-5) | Renumbering the key would make every step below a removal read as rewritten and strand row references, handlers and batch step changes | ✓ Good — Phase 3 |
| Removing a step flags only rows no remaining step uses; a removed step says in words which of its rows another step still covers (D-UAT-3) | Keeps the brief's rule, the code and the test agreeing while making silence legible | ✓ Good — Phase 3 |
| Column widths are padding-inclusive tokens; Data and Remove get their own widths; the ingredient name is the single unsized column and may wrap below about 1140px (D-UAT-6) | The Remove column had no width rule since 03-02 and painted over the Data column; honest arithmetic in tokens.css plus a test that recomputes the budget | ✓ Good — confirmed in Phase 3 UAT at 1024–1440 |
| Show-changes is URL-addressable by a `?changes` query parameter, no new route (Phase 3 D-02) | Composes with the batch route and the back button; the print route ignores it | ✓ Good — Phase 3 |
| Four derived advisories ship, not five; batch mass against the machine's minimum fill is held for SCALE-01 (Phase 3 D-05) | The packet gives machine capacity to SCALE-01 and forbids asserting a safe fit | ✓ Good — Phase 3 |
| A row's `portions` (`[{step, grams}, …]`) are what the maker authors and the row total derives as their sum; an unsplit ingredient is a one-portion row, so one rule covers split and unsplit; `step`/`splitStep` retire and split-step prose loses its amounts | The amount lived in two places that could disagree; deriving the total from the authored portions leaves one place for the number, and a one-portion row removes the second case rather than special-casing it | ✓ Good — Phase 03.2, every figure on the churned version and its 2 Aug batch provably unmoved |
| The store resets to the new shape rather than migrating to it: `DB_VERSION` bumps, the upgrade drops and recreates both object stores, a returning profile reseeds clean, and `versionLift.js` is deleted | Mark confirmed no stored record worth keeping — his profile held the seed and throwaway tests only. What a reset drops is compatibility with records held outside source, worth nothing while none exist. The discipline is deferred, not abandoned; the next shape change is expected to lift | ✓ Good — Phase 03.2, proven against a real IndexedDB |
| A blank portion means opposite things in the two places it is read, and the two are deliberately not routed through a shared helper: in the As-made column a blank contributes nothing to the reading and is never filled from the plan (D-10); in the pen a blank field keeps that portion's own stored amount, matching what the save path writes (D-01) | A helper would carry one filtering rule for two different meanings, and its second caller would be doing something the helper's name could not honestly describe | ✓ Good — Phase 03.2 gap closure; both readings asserted in full so a joined-string regression cannot pass green |
| The sketch is the acceptance target for a sketch-driven phase, read as a structural contract (element, grid placement, states, text), not as prose paraphrased through UAT → plan → checker | Phase 03.3's first gap pass lost the sketch's layout at planning: the Later row and the pen row were paraphrased into the wrong slot and the checker never opened the sketch; the second pass built to `03.3-SKETCH-CONTRACT.md` and passed | ✓ Good — Phase 03.3; the contract lists 15 scenarios the sketch does not draw, for Impeccable |
| Opener and save nomenclature (where "edit this version" versus "fork this version" is expressed), one batch record with an embedded tasting, and the end states abandon / accept-as-final are open design questions | Raised by Mark 2026-09-10 walking his own workflow; the app's Save / Save as trio and the tasting list predate the question | ⚠️ Revisit — for Impeccable before Phase 4 |
| Two contexts, Sheet and App, with prefixed tokens (`sheet-*` / `app-*`); the paper world is confined to the spread, the batch log and the print sheet, and everything outside is the App context with the D17 destination palette | Mark's 2026-09-21 design approval; one token per value app-wide, split only for a named exception | ✓ Good — Phase 03.4 |
| The hand is Caveat in sheet pen blue, for observations and ideas only, never specs or app text; served from a vendored woff2 with recorded provenance, forced-colours and print fallbacks | Approved 2026-09-21; TRUST-01 keeps every asset first-party | ✓ Good — Phase 03.4 |
| Home reads "Active work first": a lead card for the recipe with the latest event, then rows in event order; a back-dated kitchen date never moves a recipe's place | route.md; lastEventAt reads recorded and created dates only | ✓ Good — confirmed in Phase 03.4 UAT |
| Device UAT is served from the production build (`build` then `preview --host`), never the dev server | The iPad's "seconds to load" was 6 MiB of unbundled dev modules over the LAN; a device measurement against the dev server means nothing | ✓ Good — Phase 03.4 |
| Every `<a>` the app renders carries an explicit `tabindex="0"`, pinned on rendered markup per component | WebKit's TabsToLinks gate skips links on Apple platforms and Full Keyboard Access does not widen it; confirmed on the iPad in UAT rounds four and five | ✓ Good — Phase 03.4 |
| Full Keyboard Access stays off on the iPad; keyboard UAT is tap-then-Tab with it off | With it on the hardware keyboard locked until a power cycle, twice, with focus never in the page; the app has no code path that could cause it | ✓ Good — Mark, 2026-09-22 |
| The same tabindex rule for every button, checkbox and radio (38 sites) is deferred to a shared Button component rather than a gap-closure plan | Mark, 2026-09-22: "defer this for now. I like the shared component idea the best, since we are using react"; the recipe page's controls are unreachable by Tab on iPadOS until it lands | ✓ Good — built: Button, Checkbox, Radio and Select carry it, enforced by `tabindex-scan.test.js` |
| The draft logic is pure operations in `domain/` driven through hooks (`usePenDraft`, `useRecordDraft`), and the blocked-save and churn-date resets are each written in one place (`pure-ops`, Mark 2026-10-14) | Creating and editing need one editor, and the 32 and 16 repeated reset lines were the part most likely to drift | ✓ Good — Phase 5; a source test pins the shell shape |
| The library store bump (8 to 9) only adds the store and resets no profile at 8; seeding the library is its own guard, independent of the recipes guard | Adding a store needs neither a reset nor a lift; a half-seeded profile must repair itself | ✓ Good — Phase 6, device-checked on the iPad |
| `nextStepKey` is the highest key over every step, removed ones included, plus one, with no stored counter; `createRecipe` takes the caller's ids and clock | A removed step's key must never come back; the primitives stay pure and testable | ✓ Good — Phase 7 |
| `importAll` replaces a local library entry with the imported one without asking | Stored versions embed clones so no figure moves; no library editing UI exists yet | ⚠️ Revisit — decide before v2 library editing |

| The reset window: database version 9 to 10 drops and reseeds every store once (`oldVersion < 10`), reaching every profile with the 111-entry library; nothing resets on a second open | Phase 9 settles every stored shape while a reset is still free; Phase 11's first Save closes the window | ✓ Good — Phase 9, walked in WebKit and on the iPad |
| A recipe's own scale definitions carry their `kind` and travel into batches; `isScaleDefinition` lives in `domain/catalog.js` | A batch must read its tasting against the scale shape the recipe had when it was made | ✓ Good — Phase 9 |
| The Ingredients place is read-only: the lactose line shows on any entry with milk solids, not only dairy; below 760 px the source sits on its own line under the figure; facts lines are value-first | Mark's answers on Mark's List, 2026-10-19, drawn into sketch 012 (decisions 5 to 7) before quick batch 261019-arp built them | ✓ Good — Phase 9 |
| The creation editor has no Save and no machine: a creation is only its `create` draft (one at a time, Resume stands in for New recipe), Import is refused while one is kept, and Cancel deletes the draft and waits for the delete before leaving | Keeps the reset window open through Phase 10 (nothing real is stored), and equipment belongs to churning a batch (Mark, 2026-10-18) | ✓ Good — Phase 10, walked in WebKit and checked on the iPad |
| The page notice on the Notebook, the creation editor and the recipe route is sticky under the bar at the end gutter, beside Import | Pinned to the page top it scrolled off while editing at the bottom (iPad check) and covered the band's first caption (Sid's audit); Mark chose beside-import with sticky (decide-creation-notice-place) | ✓ Good — quick 261021-07s |
| After an import whose reload fails, every route shows the recovery page titled Import with one line and no button; the browser's reload is the way out | No board drew it; Mark approved it as rendered (look-p9-new-lines-live) | ✓ Good — Phase 9 |
| Save writes the recipe and its first version in one transaction and closes the reset window; a first version stays editable through Edit only until it has a batch or a child version | A created recipe is real stored data from Phase 11 on; a version a batch was made from must not move | ✓ Good — Phase 11, checked on the iPad |
| A step's stored number and a row's id never change on reorder; Move up and Move down are buttons that work from the keyboard | Reordering by identity would strand batch records and step references (the Phase 3 rule, extended to rows) | ✓ Good — Phase 11 |
| Below 724 wide the desk's jobs (New recipe, Edit, Resume, Next version, Import, Export) are left out and the editor addresses show a one-line page | The phone has one named job, recording a tasting; an editor at phone width was never drawn | ✓ Good — Phase 12 (PHONE-01); the wording is "in a wider window" (quick 261123-brl) |
| Single-line text fields are one-row textareas and every native menu renders through `Select.jsx`, which parks focus beside the menu on the iPad | iPadOS 27 Safari drops the hardware Tab from every `input` and every native `select`; no app code can catch a key the page never gets | ✓ Good — quicks 261101-lec and 261101-nrg, fix d2a2e862; passed by Mark on the iPad |
| Phone work is deferred until central storage exists; Import and Export are not a way to carry working data between devices | Each device has its own store, so the phone's one job has no real batch to work on (Mark, 2026-11-27) | — Pending — raised for the next milestone |
| A control's look is set by where it sits, not by what it is; shared controls that own their look are planned as a phase after v2.0 | The From batch menu took the square Sheet look by sitting outside the wrappers that hand out the App look; a sweep found 35 placement-dependent rules (Mark, 2026-11-28) | ⚠️ Revisit — next milestone; evidence in `.planning/notes/2026-11-28-field-chrome-sweep/` |
| Validation (`/gsd-validate-phase`, VALIDATION.md) stays off | Mark, 2026-11-28; verification per phase and the milestone audit are the gates | ✓ Good |
| Hosting is one Cloudflare Worker with static assets, worker-first: the app page answers only a page request that names no file, every missing file is a 404, HTML carries no-transform | A missing file answered with the app page would hide broken builds; no-transform keeps Cloudflare from injecting into the page (POLICY-02) | ✓ Good — Phase 14, checked by Mark on the Mac |
| One deploy command (`npm --prefix app run deploy`) gates the commit, runs the suite, stages the build from the gated commit, and checks from outside that every address answers the login or 404; a positive answer is the only proof of closed | The login exists before the first deploy (HOST-04); the Keychain token reaches only wrangler | ✓ Good — Phase 14 |
| The app moves to the bare apex `sprinkl.es`, and the old host is retired, not redirected | Mark, 2026-12-03: a short dedicated domain; nothing points at the old address yet | ✓ Done — Phase 14.1: live at `sprinkl.es` on all three devices (2026-12-05); the old host is gone from its own nameservers |
| The service worker never takes over by itself: a new build waits until the maker presses Update, which writes every kept draft, then takes over and reloads; a tab stepping aside for a newer database writes its drafts first | OFFL-02: nothing may reload under the maker; Mark's decisions D-05 to D-08 (Phase 15) | ✓ Good — Phase 15; device proof on the spike host (check-spike-update-with-pen) |
| After an Access sign-out, a device with the worker still opens its own copy; Cloudflare's signed-out page does not show | The offline design answers every app page from the device's copy; Mark ruled it not a bug (2026-12-08) | — Pending — bears on sign-out in Phase 18 (SIGN-05) |
| A sync runs on events, plus a retry that backs off after a sync ends Offline while changes wait | The first design had no timer; on the iPad, turning Airplane Mode off did not send the waiting changes (Mark, 2026-12-20) | ✓ Good — Phase 17, passed by Mark on the iPad |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-23 after Phase 17*
