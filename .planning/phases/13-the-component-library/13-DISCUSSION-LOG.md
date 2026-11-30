# Phase 13: The component library - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 13-The component library
**Areas discussed:** Beside or wrapping, Scan test boundary, Component page, Fallback ring corner, then a second round: Shell, Status item, Unchanged, Words

---

## Todo cross-reference

The matcher returned six pending todos (Recipe book print format, undo for destructive operations, validate phases 08 and 10, Mise en Place generator, Delete recipe, remove Save ceremony buttons). Mark was asked whether to fold any.

**User's choice:** "why are we still talking about validating phases 08 and 10? or any of this stuff? most of these are parked. none have anything to do with storage on cloudflare or the new component library. what's driving this?"
**Notes:** The matches were keyword hits. None folded. The validate-08-and-10 todo file is stale (validation is off) and was named for retiring later.

---

## Beside or wrapping

### Where the library components live

| Option | Description | Selected |
|--------|-------------|----------|
| Beside, own folder (Recommended) | New folder, own raw `<button>`, existing files untouched; COMP-04 provable by diff | ✓ |
| Wrap the existing ones | Library Button renders the existing `ui/Button.jsx` and adds the look | |
| You decide | Leave to planning | |

**User's choice:** Beside, own folder

### Page notice and Announcer on new pages

| Option | Description | Selected |
|--------|-------------|----------|
| Use them as they are (Recommended) | New pages import the existing files directly | ✓ |
| Re-export from the library | One import place; files do not move | |
| Library twins | New versions beside the old | |

**User's choice:** Use them as they are

### How a component is told Sheet or App

| Option | Description | Selected |
|--------|-------------|----------|
| A prop on each component (Recommended) | Explicit at the call site, readable by the scan | ✓ |
| From the surrounding context | A wrapper sets the look for what is inside it | |
| You decide | Leave to planning | |

**User's choice:** A prop on each component

### Where the library's CSS goes

| Option | Description | Selected |
|--------|-------------|----------|
| One new file (Recommended) | One library stylesheet with its own class prefix | |
| A file per component | Each component imports its own CSS | |
| You decide | Leave to planning | |

**User's choice:** Other: "I asked about best practices, and file size came up, esp. WRT CSS files. seems like a file per component, or a common base, with a file per component with deltas might be better than one huge CSS file."
**Notes:** Taken as a small common base file plus one CSS file per component, inside the library folder; tokens stay in `tokens.css`. Stated back to Mark; not corrected.

---

## Scan test boundary

### Telling new from existing

| Option | Description | Selected |
|--------|-------------|----------|
| Freeze today's files (Recommended) | A list of today's `.jsx` files is existing; anything else is new and scanned | ✓ |
| Name the v2.1 modules | Each phase lists its pages | |
| A folder for new pages | The scan covers one folder | |

**User's choice:** Freeze today's files

### What fails on a new page

| Option | Description | Selected |
|--------|-------------|----------|
| Raw tags and old components (Recommended) | Raw button, a, input, select, textarea, headings; react-router Link direct; old component imports | ✓ |
| Raw controls only | Headings and layout stay free | |
| You decide | Leave to planning | |

**User's choice:** Raw tags and old components

### Scanning the CSS

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, scan the CSS (Recommended) | Fail on any selector outside the library folder that mentions the library prefix | ✓ |
| No, JSX only | Placement styling left to review | |
| You decide | Leave to planning | |

**User's choice:** Yes, scan the CSS

---

## Component page

### Reach

| Option | Description | Selected |
|--------|-------------|----------|
| By address only (Recommended) | A real route in the production build, no link in the navigation | ✓ |
| A link in Places | Listed with the other places | |
| Dev server only | Ruled out by the roadmap's iPad Tab-walk | |

**User's choice:** By address only

### What it shows

| Option | Description | Selected |
|--------|-------------|----------|
| Stills plus a live one (Recommended) | Every state as a still in board order, and each component once live | ✓ |
| Stills only | A copy of the boards | |
| Live only | One real instance of each | |

**User's choice:** Stills plus a live one

### Address

| Option | Description | Selected |
|--------|-------------|----------|
| /components (Recommended) | Plain; avoids "library" | ✓ |
| /library | Reads like the ingredient library | |
| You decide | Leave to planning | |

**User's choice:** /components

---

## Fallback ring corner

| Option | Description | Selected |
|--------|-------------|----------|
| Drop it; a test enforces (Recommended) | No fallback rule; a ring-sweep test fails on any App-look ring under 4px | ✓ |
| Keep it, scoped to the library | Fallback in the base file, library components only | |
| Both | Fallback and test | |

**User's choice:** Drop it; a test enforces

---

## Second round (Mark chose "Explore more gray areas")

The first presentation of these four questions was dismissed by accident ("oops. I didn't mean to do that"); they were asked again unchanged.

### Shell

| Option | Description | Selected |
|--------|-------------|----------|
| Inside the shell (Recommended) | Renders like every other route; State panel in a framed cell | ✓ |
| Bare | A route outside the shell | |
| You decide | Leave to planning | |

**User's choice:** Inside the shell

### Status item

| Option | Description | Selected |
|--------|-------------|----------|
| A pure component, state as a prop (Recommended) | Draws the state and count it is given; no sync logic | ✓ |
| With a stand-in state source | Also the hook Phase 17 will fill | |
| You decide | Leave to planning | |

**User's choice:** A pure component, state as a prop

### Proving existing pages unchanged

| Option | Description | Selected |
|--------|-------------|----------|
| Diff plus screenshots (Recommended) | No existing component or stylesheet changes beyond the named files; Bishop's before-and-after in WebKit | ✓ |
| Screenshots only | Bishop's comparison alone | |
| Add an iPad look | The above plus Mark's look on the device | |

**User's choice:** Diff plus screenshots

### Specimen words

| Option | Description | Selected |
|--------|-------------|----------|
| The boards' words (Recommended) | Same sample words as sketch 018 | ✓ |
| Neutral placeholders | "Lead line", "Action" | |

**User's choice:** The boards' words

---

## Claude's Discretion

- The library folder's name and class prefix.
- Whether the scan extends `tabindex-scan.test.js` or stands alone, and how the frozen list is stored.
- How the per-component CSS files are imported; extending the source-reading style tests to the new folder.
- How the ring-sweep test runs.
- 1366 only; no phone arrangement.

## Deferred Ideas

- Swapping existing destinations, with the two parked bugs.
- Building the form controls, the Fold row and the Place.
- Retiring the stale validate-08-and-10 pending todo file.
