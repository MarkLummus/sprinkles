---
created: 2026-12-23T21:05:55.000Z
title: Let a kept draft travel between browsers and devices
area: general
source: Mark, in the session (2026-12-23)
files:
  - app/src/ui/useKeptDraft.js
  - app/src/store/repository.js
  - app/src/central/sync.js
---

## Problem

Asked how to have one store per physical device, which browsers do not allow. Mark uses three browsers on the Mac and several on the iPad. A kept draft stays in the browser it was typed in: another browser or device does not show it or say that it exists. Mark, 2026-12-23: "add travelling drafts to the list".

The idea: a kept draft goes through the central store, so a recipe or batch started in one browser or on one device can be finished in another.

For after v2.1. Not designed.

## Solution

TBD. Open before any build:

- What happens when two browsers type in the same draft. The decision of 2026-12-23, one draft per version and open in one window at a time (decide-draft-in-two-windows), rests on browser locks, which reach one browser only.
- When a draft is sent: as you type, or when you leave the page.
- What a device shows when a draft arrives, and how it says where the draft came from.
- What Cancel does to a draft that is also on another device.
- How a draft made with no connection joins one made elsewhere.
- What the policy page says, since unsaved words would then leave the device.

Related: .planning/notes/2026-12-20-live-cross-browser-sync-websocket.md.
