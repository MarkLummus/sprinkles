---
created: 2026-12-21T19:07:33.185Z
title: "Change a later version: edit it before a batch, add steps and ingredients, reorder both"
area: ui
severity: major
source: Mark, in the session (2026-12-21 and 2026-12-22)
files:
  - app/src/domain/firstVersion.js
  - app/src/ui/VersionRow.jsx
  - app/src/domain/merge.js
  - app/src/ui/useVersionPen.js
  - app/src/ui/RecipePage.jsx
  - app/src/ui/Method.jsx
  - app/src/ui/IngredientTable.jsx
  - app/src/ui/CreationSteps.jsx
  - app/src/ui/StepMoves.jsx
  - app/src/domain/creationSteps.js
---

## Problem

Mark, 2026-12-21: "it's a missing feature ... I also need to be able to reorder steps and ingredients, just like I can while creating a recipe."

Mark, 2026-12-22: "I want to edit a version before I have recorded a batch; the current workflow is awkward." Combined here at Mark's request the same day.

What the app does today (read in the code, 2026-12-22):

- Edit is offered on a recipe's first version only, while it has no batch and no next version (domain/firstVersion.js, decide-p11-first-version-editor). A later version cannot be edited after Save, even with no batch: the only way to change it is another Next version.
- The Next version pen can move a closed step up or down (quick 261123-ghk, sketch 017; RecipePage.stepOrder.test.jsx passes). It cannot add a step, add an ingredient or move an ingredient. The creation editor does all of these.

Correction: the 2026-12-21 text said the pen cannot reorder steps. It can.

Structure edits on later versions were left out of v2.0 (Mark, 2026-10-16) and stand in ROADMAP.md under version evolution.

## Solution

TBD. Two parts: Edit on any version with no batch and no next version, and the missing add and move controls in the Next version pen. Likely reuse the creation editor's step and ingredient authoring rather than build a second set.

Open before any build:

- What happens to a Sheet code already printed from a version that is then edited.
- How two devices editing the same version merge (domain/merge.js).
- Whether this needs a board from Sid first or reuses the creation boards as drawn.

Step keys are never reused (Phase 7 creation primitives); a new step in a later version must follow the same rule, and the diff and lineage readings (domain/diff.js, domain/lineage.js) must show an added or moved step or ingredient.
