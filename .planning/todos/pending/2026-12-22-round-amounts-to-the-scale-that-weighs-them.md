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

This replaces the rounding on the approved Scale boards (look-bsize-boards, 2026-12-21: whole grams, and 0.1 g under 10 g). That rule would print 0.16 g of lambda carrageenan as 0.2 g. The boards need redrawing before Scale is built.

## Solution

TBD. Open before any build:

- What makes an ingredient micro: a mark on the ingredient, or an amount under some limit. Stabilizers, emulsifiers and salt are the clear cases in the seeded recipes (0.16 g to 4.5 g). Vanilla (5 to 7 g), cinnamon (about 2.6 g) and fructose (3 to 8 g) are not clear: fructose at 4.48 g would become 4 g.
- Where it applies: only to amounts the app works out (Scale), or also to amounts Mark types. The recipe page brief rules out rounding typed grams (.impeccable/surfaces/route-recipe-version.md).
- What happens to seeded amounts that break the rule, such as 77.4 g of cream.
- Whether the totals and the Balance are worked out from the rounded amounts, and how a split amount is rounded so its parts still add up.

Related: 2026-12-20-scale-a-recipe-up-when-saving-or-when-printing.md; the parked row todo-sub-scale-advisory-per-portion.
