---
created: 2026-12-22T22:29:05.000Z
title: Enter feedback into the app while using it
area: general
source: Mark, in the session (2026-12-22)
---

## Problem

Mark: "I want to enter feedback into the app while I'm using it."

Mark, later the same day: ""Enter feedback" is a simple way for me to add Todos and bugs while I am actively using the app. They should go into Mark's list until I have a better alternative. It should record the page, and it should work offline."

No earlier todo or list row covers this (searched 2026-12-22).

## Decided (Mark, 2026-12-22)

- It is for todos and bugs about Sprinkles, entered while using it.
- They end up on Mark's List, until there is a better alternative.
- Each one records the page it was written on.
- It works with no connection.

## Solution

TBD. A proposal, not decided and not checked: the app keeps each entry on the device and sends it to the central store with the other changes, and Claude moves new entries onto Mark's List as todo and bug rows. The reason for the middle step: Mark's List lives in a claude.ai artifact, and the app calls only its own /api/ (app/src/central/client.js), so it is not expected to write to the List itself.

Open before any build:

- How entries get from the central store to the List, and when (at the start of a session, or in /marks-list).
- Where the control stands in the app, and what it is called. It needs a board from Sid.
- Whether Mark picks todo or bug, or Claude sorts them.
- The policy page: an entry leaves the device and is copied to the List, so the page has to say so first.
- The entries need a place in the device's store and the central one, so the change follows .planning/notes/2026-12-13-update-pattern.md.
