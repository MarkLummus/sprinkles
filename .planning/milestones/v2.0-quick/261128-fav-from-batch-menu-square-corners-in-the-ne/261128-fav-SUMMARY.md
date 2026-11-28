---
phase: quick-261128-fav
plan: 01
subsystem: ui-styles
tags: [css, notebook, pen, select, border-radius, bug-p12-from-batch-menu-square-corners]
requires: []
provides:
  - "From batch menu in the Next version pen takes the one App control radius"
affects: [app/src/styles/notebook.css, app/src/styles/notebook.test.js]
tech-stack:
  added: []
  patterns: ["top-level radius rule, no @media, token-only value"]
key-files:
  created: []
  modified:
    - app/src/styles/notebook.css
    - app/src/styles/notebook.test.js
decisions:
  - "Corner only: border colour, background, padding and height of the From batch menu left alone (Mark's look to decide)"
metrics:
  duration: "about 25 minutes"
  completed: 2026-11-28
status: complete
commits: 2
plan_head_before: 00f1a860fb383eeb51d8453d6af4697c6e12ec90
plan_head_after: b1ee18e59d63efd59c0c4ea1695869750cf9cb51
actuals:
  tokens: 4000
  tasks: 3
  commits: 2
---

# Phase quick-261128-fav Plan 01: From batch menu square corners Summary

One top-level rule, `.notebook-ceremony__batch-fieldset .ink-field { border-radius: var(--app-radius-control) }`, rounds the From batch menu in the Next version pen to the same 10px as Why, in WebKit and Chrome at 1366 x 1024 with a fine and a coarse pointer. Nothing else about the menu moved.

**Device-unverified: measured in Playwright WebKit and Chrome only; Mark's look on the iPad is what verifies the fix.**

## What changed

- `app/src/styles/notebook.css`: the one rule above, directly after `.notebook-ceremony__batch-fieldset`, with a comment giving the cause and the measurement. Specificity (0,2,0) beats app.css `.ink-field` (0,1,0) and `button, select` (0,0,1).
- `app/src/styles/notebook.test.js`: a new describe with two tests.
  - Test A (failed first, red): a top-level rule with that selector exists and declares only `border-radius: var(--app-radius-control)`.
  - Test B (guard, already green at HEAD, not a red test): no media block sets border-radius on the menu or on `.notebook-field .ink-field`, so the two agree at every width.
- Commits: `842e69a8` test (red, 1 failed / 126 passed in notebook.test.js), `b1ee18e5` fix.

Why the menu was square: it sits in `fieldset.notebook-ceremony__batch-fieldset`, outside `label.notebook-field`, so the field rule never reached it, and app.css sets `.ink-field` and `button, select` to radius 0. It is inside neither `.notebook-field` nor `.notebook-log` (measured with closest()); it is inside the batch fieldset.

I did not add the fieldset to the `.notebook-field .ink-field` selector list. That rule's padding shorthand would take away the chevron's room (padding-right 20px).

## Measurements

Walk: olive-oil-ice-cream-v1, Record another (Churned 2026-11-20), Save batch, Next version, so the version had two batches and the menu rendered. Scratch builds served from an ephemeral 127.0.0.1 port; WebKit 26.6 and Chrome, viewport 1366 x 1024, `matchMedia('(pointer: coarse)')` checked against each run's mode.

All four runs (webkit-fine, webkit-coarse, chrome-fine, chrome-coarse) gave the same radius result. Columns below: radius (top-left; all four corners equal after) | border colour | padding top / right / left | font size | height.

### Before

| Run | From batch menu | Why | Version name |
| --- | --- | --- | --- |
| webkit-fine | 0px, 4 corners | 10px | 10px |
| webkit-coarse | 0px | 10px | 10px |
| chrome-fine | 0px | 10px | 10px |
| chrome-coarse | 0px | 10px | 10px |

### After

| Run | From batch menu | Why | Version name |
| --- | --- | --- | --- |
| webkit-fine | 10px, 4 corners | 10px | 10px |
| webkit-coarse | 10px | 10px | 10px |
| chrome-fine | 10px | 10px | 10px |
| chrome-coarse | 10px | 10px | 10px |

Compare of before against after (scratch compare script, every property of every control in every run, including the focus ring): exactly 16 DIFF lines, all `fromBatch border-{top-left,top-right,bottom-right,bottom-left}-radius 0px -> 10px`, 4 per run, each equal to Why's radius in the same run. The script printed `ONLY-RADIUS`. No other value of any measured control changed.

## What still differs between the From batch menu and Why (after the fix)

Left alone on purpose: the row reported only the corners. Whether these should agree is Mark's look to decide.

| Property | From batch menu | Why |
| --- | --- | --- |
| Border colour | rgb(20, 20, 20) (ink) | rgb(214, 218, 215) (divider) |
| Background | transparent, rgba(0, 0, 0, 0) | rgb(255, 255, 255) (App background) |
| Padding (top / right / left) | 6px / 20px / 6px (the right side holds the chevron) | 8px / 10px / 10px |
| Height | fine pointer 34.25px; coarse 44px | 42px in both |
| Font | sans, 15px (16px coarse) | serif (Georgia), 16px |

Same in all four runs except the pointer-dependent figures (height, font size) noted above. Border width (1px solid) and text colour (rgb(31, 61, 122)) agree. Version name matches Why on border and background, and differs from the menu the same way.

## The other menus

Measured before and after in all four runs, unchanged by the fix:

- Style menu (creation editor Setup): radius 10px. Reached.
- Category menu in the ingredient picker (Add ingredient): radius 10px. Reached.
- Category menu in the Ingredients place: radius 10px. Reached.

Neither Category menu is square. Neither was changed. (The plan expected they might be.)

## Chevron and focus ring

The From batch menu's `background-image` (the two-gradient chevron), `padding-right` (20px) and its outline while `.select-stop` has focus (solid, 2px, rgb(20, 20, 20), offset 2px) read the same before and after in WebKit and Chrome, fine and coarse. The compare covers them and found no difference.

## Narrow widths

The new rule is top-level, as the `.notebook-field .ink-field` radius is, and test B guards that no media block sets either, so the menu and Why take the same radius at every width. No phone-width measurement was made (phone work is deferred project-wide).

## Deviations from Plan

None in code. Two scratch-script notes, no repo effect:
- My first measurement script reached the creation editor by `/notebook/new` directly, which redirects to `/notebook` on a fresh load; the Style and picker Category figures were taken after fixing the script to open it via New recipe, Name, Start. The premise check (menu 0px, Why 10px) was unaffected and was re-run with the corrected script. The "before" file used for the compare is the corrected run.
- Impeccable's design hook flagged two `design-system-font` findings on lines of `notebook.test.js` that I did not write (a pre-existing `var(--face-text)` regex and a declarations regex). Left standing: false positives in test code, not my edit.

## Gates

- Full suite: 138 files, 4708 tests passed (4706 at HEAD plus the two new).
- Scratch build passed (`--outDir` under the scratchpad, `app/dist` never written).
- `git diff --name-only 00f1a860 HEAD -- app` lists exactly `app/src/styles/notebook.css` and `app/src/styles/notebook.test.js`; `git status --short -- app` is empty.
- `app/dist/index.html` mtime (1795815248) and the port 4173 listener (PID 60649) are unchanged. No Vite server was started.

## Known Stubs

None.

## Threat Flags

None.

## For the orchestrator

- Closing the bug row bug-p12-from-batch-menu-square-corners and telling Mark is the orchestrator's job (the executor has no Mark's List access). Mark's look on the iPad is still needed.
- CSS-only change: no stored record changes. `app/dist` was not rebuilt, so Mark's preview on 4173 does not show the fix until he builds.

## Self-Check: PASSED

- `842e69a8` and `b1ee18e5` are ancestors of HEAD.
- `app/src/styles/notebook.css` contains `.notebook-ceremony__batch-fieldset .ink-field {` exactly once.
