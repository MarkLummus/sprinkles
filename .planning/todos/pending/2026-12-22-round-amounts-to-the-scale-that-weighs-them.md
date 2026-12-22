---
created: 2026-12-22T23:25:34.000Z
title: Round amounts to the scale that weighs them
area: general
source: Mark, in the session (2026-12-22)
files:
  - app/src/domain/composition.js
  - app/src/domain/advisories.js
  - app/src/data/library.js
---

## Problem

Mark: "Need to add rounding rules; there are some "micro ingredients" that are measured on a jeweler's scale and can be to .01g. Other ingredients need to be rounded to whole grams since the standard kitchen scale does whole grams only."

What exists today (read in the code, 2026-12-22):

- No rule rounds an amount by its ingredient. An amount prints as it was typed; computed totals show one decimal (domain/composition.js).
- The seeded olive oil and Mexican chocolate recipes store both scales (scaleResolutionG 1, precisionScaleResolutionG 0.01). Only the kitchen scale's figure is read, by one Things to check line (domain/advisories.js). New recipes carry no equipment.
- No ingredient is marked as a micro ingredient.

## Decided (Mark, 2026-12-22)

- Micro ingredients: to 0.01 g.
- Every other ingredient: whole grams.
- Micro is a mark on the ingredient, not a limit on the amount.
- Extracts, such as vanilla, carry the mark. Fructose does not.
- Only amounts the app works out are rounded, such as scaled amounts. An amount Mark typed stays as typed, so amounts already in recipes stay too.
- The totals and the Balance use the rounded amounts.

This replaces the rounding on the approved Scale boards (look-bsize-boards, 2026-12-21: whole grams, and 0.1 g under 10 g). That rule would print 0.16 g of lambda carrageenan as 0.2 g. The boards need redrawing before Scale is built.

## Solution

TBD. Open before any build:

- Whether cinnamon carries the mark: Mark is not sure (about 2.6 g in Mexican chocolate; unmarked, a scaled 2.33 g becomes 2 g).
- The rest of the marked list, for Mark to confirm. Proposed: stabilizers, emulsifiers and salt.
- Whether Mark can change the mark in the app, and where.
- Whether a typed amount the kitchen scale cannot weigh (77.4 g of cream) is pointed out. Proposed in the session, not answered.
- How a split amount is rounded so its parts still add up.
- A saved version holds its own copy of each ingredient, so versions saved before the mark exists do not carry it. The build has to say where the mark is read from.

Related: 2026-12-20-scale-a-recipe-up-when-saving-or-when-printing.md; the parked row todo-sub-scale-advisory-per-portion.
