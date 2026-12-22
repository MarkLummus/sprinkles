---
created: 2026-12-22T22:29:05.000Z
title: Print preview the recipe while editing a version
area: ui
source: Mark, in the session (2026-12-22)
files:
  - app/src/ui/PrintSheet.jsx
  - app/src/router.jsx
  - app/src/ui/useVersionPen.js
---

## Problem

Mark: "I want to print preview the recipe while I am editing a version."

The print sheet's route (/notebook/:recipeId/:versionId/print) shows a saved version only, so unsaved edits in the version pen cannot be seen as they would print. No earlier todo or list row covers this (searched 2026-12-22).

## Solution

TBD. Open before any build: whether the preview can also be printed before the version is saved (a draft has no Sheet code of its own), where it opens from, and whether it covers the creation editor too. Related: 2026-12-20-scale-a-recipe-up-when-saving-or-when-printing.md.
