# Phase 17: Changes travel between the devices - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-15
**Phase:** 17-changes-travel-between-the-devices
**Areas discussed:** Parts of a batch, The kept copy, Recipes and versions, Failed sends and CPU, Import, Words under 724

---

## Parts of a batch

### How finely is a batch cut into parts?

| Option | Description | Selected |
|--------|-------------|----------|
| Two: churn and tasting (Recommended) | Matches the stored shape and the two pens; covers churn on the iPad, tasting later elsewhere | ✓ |
| Four parts | As-made and step changes, machine readings, notes, tasting | |
| Every field its own part | Fewest clashes; a batch could end as a mix of two devices' fields | |

**User's choice:** Two: churn and tasting.
**Notes:** Recorded with it, stated to Mark and not objected to: a part counts as changed only when its content differs from what the device started from.

### Two devices each press Record another on the same version, offline, same churn date

| Option | Description | Selected |
|--------|-------------|----------|
| Two batches, no word (Recommended) | Each has its own id; both show in the list | ✓ |
| Two batches, and tell me | A fifth kind of To look at entry, new words from Sid | |

**User's choice:** Two batches, no word.

---

## The kept copy

### Where does the losing copy live?

| Option | Description | Selected |
|--------|-------------|----------|
| In the central store (Recommended) | Kept beside the record; every device gets the entry; survives a lost device | ✓ |
| Only on the device that lost | Local only; gone if that device's storage is cleared | |

**User's choice:** In the central store.

### What can you do with a kept copy?

| Option | Description | Selected |
|--------|-------------|----------|
| Kept, not shown yet (Recommended) | Kept and told as the board draws; reading or restoring is a later screen | ✓ |
| Read it on This device | Read-only view unfolding in place; needs Sid and a look | |
| Read it and put it back | The deferred choosing screen; new scope | |

**User's choice:** Kept, not shown yet.
**Notes:** The option's description said the copy is in an Export; that was then asked as its own question.

### Do kept copies come down to each device, so Export holds them?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, pulled and exported (Recommended) | Own store on the device, own section in the file, Import ignores it | ✓ |
| Central only | Devices get only the entry; the copy is read out of D1 on request | |

**User's choice:** Yes, pulled and exported.

### You press Clear on the Mac; what does the iPad show?

| Option | Description | Selected |
|--------|-------------|----------|
| Cleared everywhere (Recommended) | Clear travels as a change; the kept copy stays | ✓ |
| Cleared on that device only | Each device keeps its own list | |

**User's choice:** Cleared everywhere.

### What happens to a set-aside record afterwards?

| Option | Description | Selected |
|--------|-------------|----------|
| Tried again each sync (Recommended) | Lands and its entry goes by itself when it passes; Clear only puts the notice away | ✓ |
| Set aside until an update | Tried once more after the app updates | |

**User's choice:** Tried again each sync.

---

## Recipes and versions

### Two devices save over the same unlocked version, or the same recipe, offline

| Option | Description | Selected |
|--------|-------------|----------|
| Whole record, last wins (Recommended) | One part; the other kept as a copy and listed | ✓ |
| Cut a version into parts | Ingredients, method and notes merge separately | |

**User's choice:** Whole record, last wins.
**Notes:** Mark dismissed the first presentation of this question and the next (distracted), asked for a recap of his answers, then said "ask again".

### A pen is open, "Changed on another device" shows, and you press Save

| Option | Description | Selected |
|--------|-------------|----------|
| Your Save wins, theirs is kept (Recommended) | Save goes through as today; the other change is kept as a copy | ✓ |
| Save is held until you look | A new state with new words | |

**User's choice:** Your Save wins, theirs is kept.

### The Mac's edit to version 2 reaches the store before the iPad's batch made from version 2 as it was

| Option | Description | Selected |
|--------|-------------|----------|
| The batch wins (Recommended) | Version 2 goes back to what was churned; the edit is kept as a copy | ✓ |
| Arrival order decides | Version 2 keeps the edit; the batch attaches to it | |

**User's choice:** The batch wins.

### Two devices each press Next version on one parent, offline, same name

| Option | Description | Selected |
|--------|-------------|----------|
| Both, as siblings (Recommended) | No word; same name until one is renamed | ✓ |
| Both, and tell me | A fifth kind of To look at entry | |
| Second one is set aside | Name stays unique; a saved version is missing elsewhere | |

**User's choice:** Both, as siblings.

---

## Failed sends and CPU

### A send fails while the app stays open. When is it tried again?

| Option | Description | Selected |
|--------|-------------|----------|
| A few quick tries, then wait (Recommended) | Two or three tries over a few seconds, then the next event or Send now | ✓ |
| Wait for the next event only | One try per event | |
| Keep trying while open | A timer; amends decision 7 | |

**User's choice:** A few quick tries, then wait.

### If CPU overruns turn regular, is the Workers Paid plan allowed?

| Option | Description | Selected |
|--------|-------------|----------|
| Stay free, decide at Phase 18 (Recommended) | Plan for the free plan; a stopped request is a failed send | ✓ |
| Paid plan is allowed now | Move without coming back; amends STORE-05 | |
| Free plan is a hard limit | The phase does not close until every request fits | |

**User's choice:** Stay free, decide at Phase 18.

---

## Import

Stated to Mark as what would be recorded unless he objected: an import is the same as saving each imported record on this device; it clashes only if another device changed that record meanwhile, and never deletes. He chose "I'm ready for context" with it standing.

---

## Words under 724

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, as drawn (Recommended) | Both sentences approved; sketch 021 decision 12 closed | ✓ |
| Change the words | Sid redraws before planning | |

**User's choice:** Yes, as drawn.
**Notes:** The sentences: "This device has an older Sprinkles. Changes are saved here and send after you update. You can still read." and "This device has an older Sprinkles. Update shows here when it is ready, then your copy comes."

---

## Claude's Discretion

- The number and spacing of quick tries.
- Shapes and names for kept copies in D1 and on the device, and how Clear travels.
- Whether the export file's schema number rises for the kept-copy section.
- How a pull holds a change back from an open pen or draft.
- The cross-tab lock, the change-finding cost and the transport test ladder (the phase's spikes).
- How Sign in again leaves and returns.

## Deferred Ideas

- A screen to read a kept copy or put it back (Future Requirements).
- Telling the maker of two batches or two same-named versions arriving for one parent.
- The Workers Paid plan (Phase 18).
