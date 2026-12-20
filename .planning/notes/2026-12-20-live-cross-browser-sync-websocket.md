---
date: "2026-12-20 16:03"
promoted: false
---

## Live cross-browser sync via WebSocket (Phase 17 candidate)

Problem: with Sprinkles open in several browsers/devices, a stale tab can
save over newer work, and other tabs don't see changes until reload.

Idea: one Cloudflare Durable Object per user (single-user, so no per-recipe
rooms) holding WebSocket connections from every open browser. Use the
Hibernation API so idle sockets cost ~nothing.

Flow:
- Save stays plain HTTP → Worker → D1 (source of truth). Request carries
  the base version the edit started from.
- Stale base version on a changed recipe → reject as a clash (no silent
  overwrite); client shows the clash prompt.
- On success: bump recipe version, DO broadcasts
  {recipeId, version} to the other sockets.
- Receiving tab: no unsaved edits → refetch recipe and update IndexedDB;
  unsaved edits → show clash prompt.
- On reconnect / tab focus / wake: client asks "changes since version N"
  so missed broadcasts don't matter.

Assumptions: D1 (Phase 16) keeps a version per recipe; edits are structured
fields, so no CRDT/Yjs needed; WebSocket is a notifier only, so app still
works if it's down.

Open: per-recipe vs global change counter for catch-up; behaviour while
offline (Phase 15 shell).
