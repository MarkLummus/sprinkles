# Phase 15: Sprinkles opens with no connection - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-05
**Phase:** 15-sprinkles-opens-with-no-connection
**Areas discussed:** Decision 12 and spike order, New-build offer, Storage line + advice, Round 3 vs planning

---

## Decision 12 and spike order

### How to settle decision 12
| Option | Description | Selected |
|--------|-------------|----------|
| Evidence first | Plan 1 is the device spike; decision raised with the result before the advice is built | ✓ |
| Advised, decide now | OFFL-03 as written; spike only confirms |  |
| Required, decide now | Safari tab shows install steps instead of the app |  |

### Where the spikes run
| Option | Description | Selected |
|--------|-------------|----------|
| Spike host | Temporary hostname behind the login, removed after; a bad worker cannot stick on sprinkl.es | ✓ |
| sprinkl.es itself | Normal deploy; exact test, but risks the real address |  |
| You decide | Planner picks after research |  |

### If the login fails inside a Home Screen app
| Option | Description | Selected |
|--------|-------------|----------|
| Ship, no advice | Shell and offer ship; advice held back; storage line warns about the seven-day removal; decision 12 reopened | ✓ |
| Stop and ask | Pause after the spike |  |
| Look for a workaround | Spend a plan on a way through |  |

### How to get an expired session
| Option | Description | Selected |
|--------|-------------|----------|
| Short session on spike | Own Access app, short session |  |
| Revoke by hand | Mark revokes mid-test |  |
| Both | Short-session app plus one revoke run | ✓ |

**Note:** the spike host's option text said "same Access app"; the expiry answer gives it its own Access application (D-03).

---

## New-build offer

### Build arrives while a pen is open
| Option | Description | Selected |
|--------|-------------|----------|
| Offer anytime | Taking it flushes the kept draft, reloads, pen restores | ✓ |
| Hold while a pen is open | Hidden until no pen is open |  |
| Offer, but warn | Extra confirmation if a pen is open |  |

### Where the offer sits
| Option | Description | Selected |
|--------|-------------|----------|
| In the bar | Quiet bar item on every route, beside Phase 17 sync status | ✓ |
| Page notice | Notice under the bar until taken or dismissed |  |
| Home only | Only on the Home list |  |

### Offer not taken
| Option | Description | Selected |
|--------|-------------|----------|
| New build on cold open | Standard worker lifecycle | ✓ |
| Only when you tap | Hold the waiting worker across cold opens |  |

### Dismiss
| Option | Description | Selected |
|--------|-------------|----------|
| No, it stays | One control, Update | ✓ |
| 'Later' hides it | Second control hides it until next open |  |

---

## Storage line + advice

### Where the storage line lives
| Option | Description | Selected |
|--------|-------------|----------|
| Policy page | Live line in "What stays on this device" | ✓ |
| Home foot | Line next to the policy link |  |
| In the bar | Beside the offer and sync status |  |

### When the app asks to keep storage
| Option | Description | Selected |
|--------|-------------|----------|
| On every open | Silently until granted, then read | ✓ |
| Button on the policy page | Ask only on a press |  |
| Once, first open | Never again |  |

### Where the Home Screen advice shows
| Option | Description | Selected |
|--------|-------------|----------|
| Home + policy page | Short line at Home foot, full steps and reason on the policy page | ✓ |
| Policy page only | Only beside the storage line |  |
| Notice on first open | Once, then policy page |  |

### Records in the Safari tab vs a new Home Screen app
| Option | Description | Selected |
|--------|-------------|----------|
| Say Export, Import | Advice tells the maker to Export in the tab and Import in the app | ✓ |
| Say it starts fresh | Warning only |  |
| Wait for Phase 16 | Move the advice to Phase 16 |  |

---

## Round 3 vs planning

### Order
| Option | Description | Selected |
|--------|-------------|----------|
| Draw now, plan now | Sid draws while the phase is planned; UI plans wait for approval |  |
| Gate as written | Sid draws, Mark approves, then planning | ✓ |
| Spike first, then all | Spike as a quick task before drawing and planning |  |

### Who writes the words
| Option | Description | Selected |
|--------|-------------|----------|
| Sid on the board | Board approval approves the words that ship; advice words provisional | ✓ |
| You give them | Placeholders; Mark writes the words |  |

---

## Claude's Discretion

- Spike host name and how its build is deployed; whether the main-only deploy gate applies to spike builds (plan proposes, Mark confirms).
- When the app checks for a new build (events only, no timer).
- The order of draft flush, skip-waiting and reload.

## Deferred Ideas

- Home Screen or Add to Dock advice for a Safari tab on the Mac.
