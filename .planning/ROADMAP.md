# Roadmap: Sprinkles

## Milestones

- ✅ **v1 Develop the next olive oil recipe** — Phases 1-4 and the inserted 03.x phases (shipped 2026-10-13). Archive: `milestones/v1-ROADMAP.md`; audit: `milestones/v1-MILESTONE-AUDIT.md`.
- ✅ **v1.1 Groundwork for creation** — Phases 5-7 (shipped 2026-10-15). The code is made ready for recipe creation; no creation UI ships and no screen changes. Archive: `milestones/v1.1-ROADMAP.md`; audit: `milestones/v1.1-MILESTONE-AUDIT.md`.
- ✅ **v2.0 Recipe creation** — Phases 8-12 (shipped 2026-11-28). A maker creates a new recipe from scratch in the Notebook, authors every section of it from a real ingredient library, and makes it from a printed sheet. Archive: `milestones/v2.0-ROADMAP.md`; audit: `milestones/v2.0-MILESTONE-AUDIT.md`.

## Phases

<details>
<summary>✅ v1 Develop the next olive oil recipe (Phases 1-4, 14 phases incl. insertions) — SHIPPED 2026-10-13</summary>

- [x] **Phase 1: Read the churned recipe** - The churned olive oil recipe and its balance figures are legible in the app instead of on paper (completed 2026-09-05)
- [x] **Phase 2: Record the first batch** - The 2 Aug batch enters Sprinkles as what actually happened, snapshotted against the version it used (completed 2026-09-06)
- [x] **Phase 3: Develop the next version** - Version 2 is created, adjusted, and compared against the churned version without disturbing it (completed 2026-09-08)
- [x] **Phase 03.1: The imprint and the binder** (INSERTED) - The recipe page gains its front-matter band and every control leaves the printed spread; the pen reads as the page; the binder replaces browser chrome (completed 2026-09-09)
- [x] **Phase 03.2: The portion and the reset** (INSERTED) - Portions become the authored amount and the total derives; `step`/`splitStep` retire; the store resets to the new shape and the seed is rewritten, rather than migrating (completed 2026-09-10)
- [x] **Phase 03.3: The front-matter rows and the page in step order** (INSERTED) - The imprint and the tray retire into two front-matter rows; the table reads in step order; the pen's method opens read-only (completed 2026-09-10)
- [x] **Phase 03.3.1: The full battery: the record pen rebuilt from sketch 007** (INSERTED) - The record pen carries the full tasting battery as sketch 007 draws it (completed 2026-09-13)
- [x] **Phase 03.3.1.1: Record pen conformance polish** (INSERTED) - The 18 untriaged conformance gaps between the shipped record pen and the structural contract are closed (completed 2026-09-16)
- [x] **Phase 03.4: The design layer in code** (INSERTED) - The App palette, Sheet-prefixed tokens, the hand and Home land in code (completed 2026-09-22)
- [x] **Phase 03.5: Separate the recipe from the sheet** (INSERTED) - The recipe record and the version's Recipe Sheet are separate in the store, the routes and the page (completed 2026-10-02)
- [x] **Phase 03.6: Per-step shared ingredients** (INSERTED) - A shared ingredient's lines and a step can be removed without touching the other steps (completed 2026-10-06)
- [x] **Phase 03.7: Before you start as its own Sheet section** (INSERTED) - Before you start is its own Sheet section above the Ingredients, and the ingredients table prints by step groups
- [x] **Phase 03.7.1: Hide draw temperature** (INSERTED) - Time to draw temp. no longer shows on any screen
- [x] **Phase 4: Prepare the next version for making** - The new version prints as a bench sheet, matches back to its code, and the whole loop is usable and recoverable (completed 2026-10-13)

Full phase detail, plans and progress: `.planning/milestones/v1-ROADMAP.md`.

</details>

<details>
<summary>✅ v1.1 Groundwork for creation (Phases 5-7) — SHIPPED 2026-10-15</summary>

- [x] **Phase 5: Split the recipe page** (6/6 plans) - The recipe page's draft logic moves into pure domain operations behind hooks, leaving `RecipePage` as the route shell; the maker sees no change (completed 2026-10-14)
- [x] **Phase 6: The ingredient library in the store** (3/3 plans) - The ingredient library becomes an object store behind the repository seam, seeded, exported and imported, and editing it never moves a stored figure (completed 2026-10-14)
- [x] **Phase 7: Creation primitives** (3/3 plans) - Framework-free functions create a recipe with a root version, hand out step keys that are never reused, and build a row from a library ingredient (completed 2026-10-15)

Full phase detail, plans and progress: `.planning/milestones/v1.1-ROADMAP.md`.

</details>

<details>
<summary>✅ v2.0 Recipe creation (Phases 8-12) — SHIPPED 2026-11-28</summary>

- [x] **Phase 8: Split the recipe page along its jobs** (6/6 plans) - `RecipePage` is cut into the modules creating and editing share; the maker sees no change (completed 2026-10-17)
- [x] **Phase 9: The library and the stored shapes, plus the two places** (17/17 plans) - The reviewed library reaches every profile with provenance, every shape creation stores is settled, and the Ingredients and Notebook places open (completed 2026-10-19)
- [x] **Phase 10: The creation editor, without Save** (12/12 plans) - A maker starts a recipe from the Notebook with only a name and authors all of it but its steps against live figures (completed 2026-10-21)
- [x] **Phase 11: Steps, structure, save and print** (14/14 plans) - A maker authors and shapes the Instructions steps, saves the recipe as its first version, and prints it as a bench sheet (completed 2026-11-15)
- [x] **Phase 12: Showing a recipe's own scales and problems, and the whole loop** (16/16 plans) - The record pen, the reading and the printed log show a created recipe's own scales and problems, and a created recipe survives the whole loop on the iPad (completed 2026-11-28)

Full phase detail, plans and progress: `.planning/milestones/v2.0-ROADMAP.md`.

</details>

## Later

**After v2.0.** Not phases yet; each is numbered when its milestone is defined with `/gsd-new-milestone` (phase numbering continues at 13). From the v2.0 requirements' Future Requirements (`milestones/v2.0-REQUIREMENTS.md`), Mark's v2.0 scope of 2026-10-16 and his decisions during v2.0:

- Version evolution (structure edits on later versions): structure edits on a later version, and batches recording reordered or new steps. Deferred from Phase 03.5 (Mark, 2026-09-23), from v1.1 (Mark, 2026-10-14) and out of v2.0 (Mark, 2026-10-16), which allows structure edits on a first version only, until it has a batch or a child version.
- Show changes for dropped, added and moved steps and rows.
- Library editing (ING-01): creating and editing library ingredients, with provenance; the `importAll` overwrite policy is decided (decision 16): stop and ask for each entry that differs.
- Bounded transformation calculations (ING-02).
- The storage upgrade path: lift records instead of dropping stores, and show storage failures in the UI.
- Import hardening: the validator edge cases from the v1 audit.
- The Recipe book, Idea log and Kitchen places, and the Recipe book print format.
- Central storage: one store across the Mac, iPad and iPhone (D16 still open). All further phone work waits on it, and Import and Export are not the way to carry working data between devices (Mark, 2026-11-27; Mark's List `todo-central-storage-across-devices`).
- Shared controls that own their look, with Sheet or App as the only switch; Sid inventories the controls first (Mark, 2026-11-28; Mark's List `todo-shared-controls-own-their-look`, with two parked bugs assigned to it).
- The tech debt listed in `milestones/v2.0-MILESTONE-AUDIT.md`: open review warnings in phases 9 to 12, and the security reviews for phases 8 and 12.

---
*Roadmap created: 2026-09-05; Milestone 1 archived 2026-10-14; v1.1 archived 2026-10-15; v2.0 archived 2026-11-28*
