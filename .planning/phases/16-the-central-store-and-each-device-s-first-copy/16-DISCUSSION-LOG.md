# Phase 16: The central store and each device's first copy - Discussion Log

> **Audit trail only.** Do not use this log as input to planning, research or execution agents.
> The decisions are captured in CONTEXT.md; this log keeps the alternatives that were considered.

**Date:** 2026-12-13
**Phase:** 16-the-central-store-and-each-device-s-first-copy
**Areas discussed:** Who writes the seed, Data version's number, Drafts on replace, D16's wording

---

## Who writes the seed

| Option | Description | Selected |
|--------|-------------|----------|
| Server, on first sight (Recommended) | The seed is built into the Worker as data; the first verified request of a maker writes its seed with fixed ids in one guarded write that is harmless to repeat; no device sends seed records | ✓ |
| The deploy command | A deploy step writes the seed once for Mark's email; works only for emails known at deploy time | |
| The first device | The first device to join sends up its own seed, marked as seed; needs a special path and races a second device | |

| Option | Description | Selected |
|--------|-------------|----------|
| No, written once (Recommended) | Later builds' seed changes never touch the central copy | |
| Add new ones only | A seed record with a new fixed id is added to every maker; existing records are never touched; the server tracks which seed it last wrote | ✓ |

**User's choice:** the server seeds on first sight; a later build adds only seed records with new ids.

---

## Data version's number

| Option | Description | Selected |
|--------|-------------|----------|
| Its own number (Recommended) | Rises only when a record's shape changes; the database version still rises for added stores (Phase 16: 10 to 11) | ✓ |
| Same as the database | One number, but Phase 16's own stores would refuse every device on the old build | |

**User's choice:** its own number.

---

## Drafts on replace

| Option | Description | Selected |
|--------|-------------|----------|
| Keep fits, drop the rest (Recommended) | A draft whose version is in the central copy and still fits stays; the others go with the device's copy; no new words | ✓ |
| Wait for the draft | Getting your copy waits until drafts are saved or cancelled; adds a state not on the approved board | |
| Drop every draft | A clean start that also throws away typing on seed versions | |

**User's choice:** keep the drafts that fit, drop the rest.

---

## D16's wording

| Option | Description | Selected |
|--------|-------------|----------|
| Name the provider (Recommended) | D16 names Cloudflare (a Worker, D1, the login); moving hosts reopens it; on-screen words unchanged | ✓ |
| Shape only | D16 commits to the shape and leaves the provider to the project record | |

| Option | Description | Selected |
|--------|-------------|----------|
| Approve the draft here | Mark approves the draft in the discussion | |
| Look row later (Recommended) | The planner writes the entry as the first task; a look row on Mark's List; nothing writes a record until it is approved | ✓ |

**User's choice:** name the provider; approve the words on a look row before anything writes a record.

---

## Claude's Discretion

- How much of the bar status item Phase 16 builds beyond the Update needed state.
- The data version's name and first value, and its relation to the per-record schema versions and the export file schema.
- The Worker test approach (spike) and the table and key names.

## Deferred Ideas

None.
