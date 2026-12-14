# Product

<!-- impeccable:product-schema 1 -->

Product authority is `product-requirements/` (accepted decisions D01–D18 in `03-decision-register.md`; read `README.md` first). This record carries the durable product truth Impeccable needs for design work and marks what is deliberately undecided. It does not restate the register and must not drift from it. Delivery status lives in `.planning/` (GSD).

## Platform

web

## Stack

React with JSX, bundled by Vite, as recorded in `CLAUDE.md`. Provisional through GSD Phase 1 and ratified on real code afterwards; TypeScript is not adopted. Domain math (balance figures, freezing behaviour, advisories) lives in framework-free modules. Persistence is settled (D16): each device keeps a full copy behind a repository seam, and one central copy per signed-in maker is held in Mark's Cloudflare account.

## Users

Serious home ice cream enthusiasts, defined by motivation rather than equipment or vocabulary (D01): people who develop flavours, adapt published recipes, or repeat favourites, and who want to understand why a batch turned out the way it did. They can begin with "it was too hard to scoop" and go deeper into composition when it helps. Persona attributes beyond motivation are unvalidated.

Mark is the first user and is inside the persona. His 29 churn-log sheets (Aug 2024–Apr 2026) are the primary evidence of how the loop is actually lived.

## Product Purpose

Sprinkles brings recipe development, preparation notes, and batch results together so each attempt can inform the next. Its promise: make something you like, understand how it turned out, and know what to keep or change next time.

Success for the first milestone (D14): Mark can develop and prepare the next version of his olive oil ice cream in Sprinkles while the churned version and its batch record stay intact. Success does not require proof that the next batch tastes better, and does not require automated diagnosis.

Longer-run success: a maker can bring in a real recipe without retyping, see what needs clarifying, record an attempt with little effort, retrieve what they used and did, and make more deliberate changes over successive batches. Numerical targets are not yet established.

## Positioning

Sprinkles connects what was planned (the recipe), what was actually done (the batch), and how the result was experienced (observations), and keeps those three layers distinct. A recipe app shows ingredients and steps; a calculator shows balance figures. Sprinkles keeps history honest: a batch refers to the exact recipe state and ingredient coefficients it was made with, editing today never rewrites yesterday, balance is an assessment under stated assumptions rather than a verdict, and unknowns stay visibly unknown instead of being invented.

## Vocabulary and lineage

The product uses **recipe** for any makeable formulation, including a reusable base. A recipe has its own identity, saved versions, batches, and history.

- A **base** is a reusable foundation intended to receive flavours or other additions, usually unflavoured. It may be created by the maker, developed in Sprinkles, or originate from a published source; publication or popularity does not define it.
- An **adaptation** is a distinct recipe developed from a base or another recipe. It preserves the specific version it began from, then has its own identity and history. An Olive Oil & Rosemary recipe, for example, may adapt a particular Olive Oil version; later Olive Oil edits never rewrite that starting point.
- A **version** is a saved state in the development of the same recipe. Changing Olive Oil's oil amount or sweetener balance produces another Olive Oil version. A version is an actual preserved recipe state, not merely a possible change.

Intent, rather than the size or kind of ingredient change, distinguishes a version from an adaptation. Adding rosemary may remain an experiment within Olive Oil's development or begin a distinct Olive Oil & Rosemary recipe; the maker chooses, and Sprinkles never infers that choice from ingredient differences alone.

A proposed Next time adjustment remains a note until the maker saves a version. A batch records making one particular version, and several batches may record attempts from that same version. Template and duplicate are not interchangeable with these terms.

## Workspaces and Recipe Book selection

Sprinkles has three connected working spaces, distinguished by the maker's intention rather than by isolated document types:

- The **Idea log** captures flavours, combinations, inspiration, and things to try. An idea needs neither ingredients nor quantities. Pursuing one starts recipe development in the Notebook.
- The **Notebook** develops a recipe through versions, batches, observations, and Next time plans. Unsuccessful attempts remain because they explain how the recipe evolved. **Notebook** is the chosen name because it comfortably holds recipes, calculations, observations, and experiments without implying a daily or strictly chronological record; that is a product preference, not research evidence.
- The **Recipe book** is where a maker finds dependable recipes and bases to make or build from, with review and printing close at hand. **Bases** identifies the reusable foundations within that collection.

**Add to Recipe Book** selects a particular version as **ready to make**; **Update Recipe Book version** changes that selection. It does not mark the recipe completed, move or duplicate its development history, or sever its Notebook connection. An earlier trusted version may stay in the Recipe book while the maker continues developing newer versions, and later experiments never silently change the version selected for the book. The Recipe book can also retain imported recipes in their original units.

A maker can record a batch from a Recipe-book recipe without entering development mode. That batch still belongs to the selected version and appears in its Notebook history. Capturing an idea, developing a recipe, and choosing a trusted version therefore change the activity and view, not the relationships between the work.

## Operating Context

### Approved product vocabulary and measurement domains (D17, 2026-09-19)

The complete language authority is `product-requirements/05-domain-and-language.md`. **Adapt** creates a distinct recipe from a specific version; **Next version** continues the same recipe. **Recipe Sheet** and **Sheet** are synonyms for a version's readable, editable, printable presentation. Recipe name and Recipe description belong to its enduring identity; Sheet title and Sheet description are version-owned and may differ. Version name and Why identify and explain the revision. Unsaved work is a Draft or Version draft.

Notebook ingredient quantities are governed in grams. Imports retain original volume, weight, or mixed units, source text, and attribution. **Develop in Notebook** makes conversion deliberate; preserve Original quantity, Quantity in grams, Conversion basis, and Estimated status. Missing values stay missing and limit calculations. Conversion does not itself create an adaptation. A Base is a reusable recipe role regardless of units. Source recipe describes a relationship; Imported recipe describes intake, not a separate data species.

Shared foundations are **Ingredients** (composition and provenance, not Pantry inventory) and **Kitchen** (Equipment, with Kitchen setup only if named combinations are supported). Equipment range claims retain their source and distinguish measured experience from estimates; relevant context belongs to the batch history. **Ask an expert** is a contextual, **AI-assisted** capability; a saved exchange is a **Consultation**. **Next time**, **Suggestion**, and **Experiment plan** distinguish maker notes, AI advice, and an intentional future test. Detailed interfaces and delivery remain to be scoped.

- **Desktop formulates.** Recipe development, comparison, and printing happen at a laptop or desktop.
- **Paper works the kitchen.** The printed bench sheet is the artifact at the machine; ink on it (as-made grams, struck steps, draw temperature, tasting marks) is the batch's first record. Days pass between printing and returning to the app.
- **The phone copies a tasting.** One named job, set out in "On the phone" below. The phone is not a formulation target.
- **The working case.** Olive oil ice cream, 50 g oil, 800 g, churned 2 Aug 2026 in two 16 oz jars in a circulator bath, Whynter machine, 1 g kitchen scale plus 0.01 g precision scale. Its printout, batch-log photos, and transcription exist (see Evidence).
- **Rituals from the binder.** Print, weigh with a mise-en-place tick per row, write over printed grams when reality differs, note process values sparsely, record a verdict about half the time, and carry a "to fix" list forward by hand.
- **Evaluation.** Troubleshooting other makers' recipes is a discovery and evaluation exercise with human review (D02, D15), not a product entry point.

### On the phone (Mark, 2026-11-15)

This section is the product brief for phone jobs. Surface briefs point here and do not restate it.

**The one named job: record a tasting.** A day or more after churning, the maker tastes with the printed tasting log in hand, marks it in ink, then types those marks into the app on the phone. The phone copies; the ink is still the first record, as "Paper works the kitchen" says. Nothing here asks the phone to be where a tasting is first written.

**The batch log is typed at the desk or on the iPad.** The batch record pen keeps working at phone width as built (2026-10-02), but recording a batch is not a phone job. This replaces the 2026-10-02 wording that the phone transcribes both.

**Not for the phone.** Creating a recipe, editing a version, starting a next version, and import and export. At phone width their entry points are left out: New recipe, Edit and Resume editing, Next version, Import and Export. Print sheet is the stated exception and stays. Mark has not said he prints from the phone, only that the control stays.

**Everything else is the same page, narrower.** Reading a recipe and finding one are not named phone jobs (Mark, 2026-11-15). Their pages keep working at phone width, with no sideways scroll, and get no phone boards or iPhone checks of their own.

**Standing limits.**
- No recipe creation on the iPhone (Mark, 2026-10-18).
- The iOS keyboard bar skips the scale stops; left as it is (Mark, 2026-10-03).
- A button focused from code shows no focus ring after a finger tap.
- Nothing live at the machine, no timers, no reading from a photo.

**What gets drawn and checked at phone width.** The tasting pen and the tasting as it reads get a phone-width board whenever they change, and they are what an iPhone check covers. Nothing else gets a phone board or an iPhone check of its own, the batch pen included.

**Phone width, and what hiding means (Mark, 2026-11-15).** Phone width is below 724, the app's one phone cut; a narrow iPad split view below 724 loses the same controls. A kept new-recipe draft still shows its row in the Notebook at phone width; only its Resume button is left out. A hidden job's address reached another way at phone width (a saved link, a kept draft) shows a one-line page saying the job is done at the desk or on the iPad; its wording is not written yet and needs a board.

**Not yet said.** Whether the Ingredients place is held to the same no-sideways-scroll rule at phone width; Mark has not spoken on it.

## Capabilities and Constraints

**Milestone 1 capabilities** (GSD `.planning/REQUIREMENTS.md`, IDs derived from the packet): open the churned recipe with balance figures and their basis; record the first batch with as-made deviations, measured values, and an own-words result; create and edit version 2 with lineage and a change reason citing the batch; compare versions in grams, % of batch, and figures; structural advisories with their basis; print a bench sheet (formula with as-made column, method with typed targets, blank batch-log page, human-readable short code). Batch size stays 800 g; ingredient handling stays within the recipe's twelve rows.

**Later milestones (accepted direction, not yet scoped):** pasted-text import first, URL and file import later, photo import after discovery (D03); components (D05); ingredient library and provenance editing (D09); scaling (D10); diagnosis and experiment planning (D07); comparison across attempts; an Idea log, Notebook, and Recipe book; bases, adaptations, and a curated collection that can help a maker begin without a blank page.

**Constraints that bind design:**

- Separate recipe, version, actual batch, observation, and proposed next attempt; historical context is preserved (D04). A batch snapshots the specific version and coefficients it was made with; an adaptation preserves the version it began from.
- Treat the Idea log, Notebook, and Recipe book as connected views and activities around the same work. Selecting a Recipe-book version preserves its identity, provenance, batches, and development history.
- Balance is an assessment under assumptions, never a gate or guarantee (D06). Out-of-range recipes still save and print.
- Familiar words by default, technical detail available (D11). Terminology authority is `product-requirements/05-domain-and-language.md`.
- Preserve missing, inferred, and estimated information visibly; do not invent precision (D03, D09).
- Derived advice is structural; it must not predict sensory outcomes.
- Printing is not a batch trigger; a batch is created on return.
- No external model calls or network import without a stated policy (TRUST-01).
- Outcome dimensions are four fixed core axes — hardness, scoopability, smoothness, sweetness — plus the axes each recipe declares for itself (Mark, 2026-09-06, in `.impeccable/surfaces/route-recipe-batch.md`).

**Explicitly undecided (do not settle in design work):**

- Labels for stars/ratings, Optimize, and Scale; whether an overall rating control exists (D12). D17 settles Base and Adaptation terminology.
- What happens when two devices change the same thing while offline (keep both and say so, or the latest save wins); Mark decides after research.
- Ingredient seed dataset (three candidates disagree on coefficients); chosen in GSD Phase 1 planning.
- Accessibility standard: WCAG 2.2 AA is proposed and not yet confirmed as the product standard. GSD requirement UX1-01 tests text contrast at AA for milestone 1.
- Supported equipment families beyond the working case.
- Whether/how a "proposed next attempt" entity gets built — named in the product's own separation of recipe/version/batch/observation/proposed-next-attempt but never implemented (today, developing and saving a next version are the same action). Surfaced concretely by the council data-contract exchange (`product-requirements/research-reference/sprinkles-council-data-contract-v1.1.md`): an accepted council experiment needs two landing spots — a proposed new version, or a proposed recording protocol on the *existing* version when no formula changes — neither of which exists yet.
- How the Idea log, Notebook, Recipe book, bases, and adaptations are introduced in the interface and data model; the vocabulary and relationships are confirmed, but these are not yet milestone-1 features.
- Sourcing, attribution, permissions, and any editorial policy for published bases. A published-base collection cannot ship until this review is complete.

## Brand Commitments

The name **Sprinkles** is binding. Nothing else is. The following exist as incumbent evidence that design work may preserve, expand, or replace, each with Mark's approval (D13):

- "The Cupping Form" visual world built in the earlier attempt at `~/Documents/projects/old-sprinkles/DESIGN.md` and `.impeccable/direction-contract.md`: printed black, recorded ink blue, colour identifies and form carries state, Archivo and Archivo Narrow, light only, print-native.
- The cone-and-scoop icon and slate-blue palette from `design-explorations/` (26 JSX mockups, with mint and teal palette variants evaluated and not chosen).

Confirmed by Mark on 2026-09-18 (D13 authority, first confirmation): the paper world is binding inside three frames only — the recipe spread on screen, the batch and tasting log (black, blue, and a highlighter still to be drawn), and the printed sheet. Outside those frames the app uses a colorful context and navigation layer: a fixed destination palette for the app's own marks and guidance. The 2026-09-21 palette approval supersedes recipe-specific identity colours: use Option B with the revised Ingredients green and the approved app neutrals, specified in DESIGN.md. Shared interaction and feedback treatments remain unresolved. Colour never carries a verdict anywhere (D06). Direction contract: `.impeccable/surfaces/route.md`.

Voice (from the brief): knowledgeable, welcoming, precise; respects experimentation and taste; explains terms without condescension; candid when evidence is insufficient. Avoid "your recipe is correct," "this will fix it," and equating one sensory word with one metric.

## Evidence on Hand

- `product-requirements/` — brief, decision register, requirements, domain and language guide, framework handoffs; research references on demand.
- `Ice Cream Log Pages/` — 29 photographed churn sheets and their audit (15 of 29 batches have a recorded verdict; print dates mislead; six pages carry hand-overwritten grams).
- Working case: `~/Downloads/olive-oil-ice-cream-800g_1.md` (the churned version), `~/Downloads/IMG_2485–2489.HEIC` (annotated printout and filled batch log), transcription in `~/Documents/projects/old-sprinkles/src/data/olive-oil.js` (approved for reuse as data).
- Balance engine prototype `~/Downloads/balance_engine.py`; seed ingredient database `~/Downloads/sprinkles-ingredient-seed-db.json`; Ice Ed exports `~/Downloads/ingredients.json` and `recipe-Mexican Chocolate v4.json`.
- Prior review/print implementation in `~/Documents/projects/old-sprinkles/src` (React + Vite slice, verified 13/13 against the sheet). Reference only; not built on.
- Decision histories for stack/storage and print/batch/QR in `~/Downloads/` — directional, not binding.
- Ice Ed, Mark's existing web app, for clarification of legacy behaviour.
- `product-requirements/research-reference/sprinkles-council-data-contract-v1.1.md` — a settled interop policy (10 governing principles) negotiated with an external "ice cream council" for a future "ask an expert" feature (recipe design, troubleshooting, experimentation), with the council's original v1 contract filed alongside it in `icecream-council-v1/`. Directional, not binding: nothing here is scoped or built; adopting it is its own future product decision (TRUST-01 policy, D16-adjacent storage question).

Absent, and not to be fabricated: user interviews beyond Mark, testimonials, customers, pricing, benchmarks, deployment, and any validated numerical success target.

## Product Principles

1. **Begin with the result the maker wants.** Recipe, base, batch, icy, scoopable, "next time" lead; PAC and POD support understanding rather than define the entry.
2. **Separate facts from explanations.** Instructions are not proof of what happened; an observation is not its cause; a proposal is not a change made.
3. **Make uncertainty visible.** Missing quantities, unclear steps, and estimated coefficients stay visible and limit what the app claims.
4. **Keep everyday use lightweight.** Making a familiar recipe or recording a good result is quick; ask for more only when it would materially improve advice.
5. **Support judgment, not guarantees.** Balance and advice explain their reasoning and leave the maker in control.
6. **Preserve connected work across intentions.** Capturing an idea, developing a recipe, and selecting a ready-to-make version must not discard or silently rewrite the lineage that connects them.
7. **Tell assets from processes, and join them on purpose.** An asset (a recipe, its Sheet, an ingredient) is what a maker keeps; a process (making, importing, adapting, developing a version) is what happened to it (D18). Keep them distinguishable everywhere, and decide deliberately where to show them together. Bring a process's evidence into an asset's context when the evidence is about that asset and reading them together helps: the batch's as-made grams on the Sheet show what was actually weighed against what was planned. Even there, the evidence stays visibly the process's own (in pen, dated, citing its batch) and never becomes part of the asset.
