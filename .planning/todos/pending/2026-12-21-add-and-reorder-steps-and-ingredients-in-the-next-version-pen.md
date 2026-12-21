---
created: 2026-12-21T19:07:33.185Z
title: Add and reorder steps and ingredients in the next-version pen
area: ui
severity: major
source: Mark, in the session (2026-12-21)
files:
  - app/src/ui/useVersionPen.js
  - app/src/ui/RecipePage.jsx
  - app/src/ui/Method.jsx
  - app/src/ui/IngredientTable.jsx
  - app/src/ui/CreationSteps.jsx
  - app/src/ui/StepMoves.jsx
  - app/src/domain/creationSteps.js
---

## Problem

Mark: "it's a missing feature ... I also need to be able to reorder steps and ingredients, just like I can while creating a recipe."

When making a next version (the version pen on the recipe page), Mark cannot add instruction steps, and cannot reorder steps or ingredients. The creation editor already lets him do all three (CreationSteps.jsx, StepMoves.jsx, domain/creationSteps.js). No earlier todo, list row, note or roadmap entry covered this (searched 2026-12-21).

## Solution

TBD. Likely reuse the creation editor's step authoring and moves in the version pen rather than build a second set. Before planning, check what the pen allows today, against useVersionPen.js, Method.jsx and IngredientTable.jsx. Step keys are never reused (Phase 7 creation primitives); a new step in a next version must follow the same rule, and the diff and lineage readings (domain/diff.js, domain/lineage.js) must show an added or moved step. Whether this needs a board from Sid first or reuses the creation boards as drawn is a question for Mark.
