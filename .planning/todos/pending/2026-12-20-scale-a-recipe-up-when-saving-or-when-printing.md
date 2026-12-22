---
created: 2026-12-20T23:21:59.013Z
title: Scale a recipe up, when saving or when printing
area: general
severity: minor
source: Mark, in the session (2026-12-20)
files: []
---

## Problem

Mark: "need to scale a recipe up, either when saving or when printing: TBD"

A maker needs to make a recipe in a larger amount than it was written for. Where the scaling happens is open: when a version is saved (a scaled version is stored), or only when the Sheet is printed (the stored version stays as written and the print shows scaled amounts).

## Solution

Decided 2026-12-21 (`decide-scaled-batch-saves-as`): both. A maker can save a scaled recipe as a new version, or scale only the printed Sheet and leave the version as written. Sid draws batch size in the version pen; lands in the Balance and batch size milestone.

TBD. Which of the two (or both), how the amount is chosen, and what a scaled print or version says about its scale are decisions for Mark and Sid before any build. A version stores its own rows' coefficients (a structuredClone of the library entry), so scaling changes amounts, not coefficients.

Rounding changed 2026-12-22 (Mark): micro ingredients to 0.01 g, every other ingredient to whole grams. This replaces the rule on the approved Scale boards. See 2026-12-22-round-amounts-to-the-scale-that-weighs-them.md.
