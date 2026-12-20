---
date: "2026-12-20 16:03"
promoted: false
---

## Live sync push via WebSocket (to consider after Phase 17)

Corrected 2026-12-20 against what Phase 17 built. The first draft called this a Phase 17 candidate and
assumed Phase 17 had none of it; most of it is already there.

### What Phase 17 already does

- Every saved change carries the base it started from (`baseRev` per record). The Worker writes to D1,
  the source of truth.
- A stale save never overwrites silently: a clash keeps the last change, saves the other as a copy
  (`kept_copies`), and the device lists it under To look at ("Changed on two devices...").
- A change that arrives while a pen is open waits for it: "Changed on another device. What you typed is
  kept; the change shows once you save or cancel."
- Catch-up: `GET /api/changes` pulls everything since the device's cursor, a per-maker sequence (one
  counter for all records), so a missed check loses nothing.
- Tabs on the same device tell each other over a BroadcastChannel.
- A device checks when Sprinkles opens, when its tab comes back into view (visibilitychange, pageshow),
  when it goes back online, a second after a save, and on Send now. There is no timer and no push.

### The gap

A tab that stays in view on another device does not learn of a change until one of those triggers fires.
Mark sees it as having to leave and come back to the tab (check-sync-mac-ipad, 2026-12-20).

### The idea

One Cloudflare Durable Object per maker (single-user, so no per-recipe rooms) holding a WebSocket from
every open browser, on the Hibernation API so idle sockets cost almost nothing.

- Saves stay plain HTTP to the Worker and D1, unchanged.
- After a send settles, the Worker tells the maker's Durable Object, which broadcasts the new sequence
  number to the other sockets.
- A receiving tab runs its ordinary pull from its cursor. No new merge path: an open pen still holds the
  change, and a clash is still a kept copy.
- The socket is a notifier only. If it is down, the existing triggers still catch up; on reconnect the
  tab pulls once.

### Open

- Worth it at all for one maker on two devices, against the cost of a Durable Object and a socket per
  open tab (and the Workers paid plan question already parked for Phase 18, D-14).
- Offline (the Phase 15 shell): the socket simply drops; the online trigger already pulls.
- Whether the broadcast should wake a tab that is hidden, or only tabs in view.
