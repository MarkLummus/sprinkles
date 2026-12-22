---
created: 2026-12-22T22:30:11.000Z
title: Edit a version before it has a batch
area: ui
source: Mark, in the session (2026-12-22)
files:
  - app/src/domain/firstVersion.js
  - app/src/ui/VersionRow.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/domain/merge.js
---

## Problem

Mark: "I want to edit a version before I have recorded a batch; the current workflow is awkward."

Today Edit is offered on a recipe's first version only, while it has no batch and no next version (domain/firstVersion.js, decided on decide-p11-first-version-editor). A later version cannot be edited after Save, even with no batch: the only way to change it is another Next version. Structure edits on later versions were left out of v2.0 (Mark, 2026-10-16) and stand in ROADMAP.md under version evolution.

Which part is awkward is not yet known: that a later version has no Edit, or how Edit on a first version works.

## Solution

TBD. The likely shape is Edit on any version with no batch and no next version. Open before any build: what happens to a Sheet code already printed from that version, and how two devices editing the same version merge (domain/merge.js). Related: 2026-12-21-add-and-reorder-steps-and-ingredients-in-the-next-version-pen.md.
