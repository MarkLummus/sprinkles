---
phase: quick-261128-g9l
plan: 01
quick_id: 261128-g9l
subsystem: ui-styles
tags: [css, notebook, pen, from-batch-menu, bug-p12-from-batch-menu-square-corners]
status: complete
requirements:
  - bug-p12-from-batch-menu-square-corners
key-files:
  modified:
    - app/src/styles/notebook.css
    - app/src/styles/notebook.test.js
decisions:
  - "Background is background-color: var(--app-background), the longhand, equal to Why and Version name; the shorthand would reset the chevron image."
  - "Height target is Version name's (and the Style menu's), not Why's 42px, as the orchestrator confirmed."
  - "Text colour, font and the app's coarse touch floor left alone."
commits: 2
plan_head_before: 93f6d45eee78caa7e391550beaf144f61d7deed2
plan_head_after: d4f1b6a56f6651aadc62f8683c3a24059bd05205
actuals:
  tokens: 6000
  tasks: 3
  commits: 2
---

# Phase quick-261128-g9l Plan 01: From batch menu takes the pen field look Summary

The From batch menu in the Next version pen now has the Style menu's padding and border and the pen fields' white background, so it reads as one of the pen's fields next to Why and Version name. It is a CSS-only change to one existing rule.

**Device-unverified: measured in Playwright WebKit and Chrome only; Mark's look on the iPad is what verifies the change.**

## What changed

- `app/src/styles/notebook.css`: the existing top-level rule `.notebook-ceremony__batch-fieldset .ink-field` grew from one declaration to four, in this order: `padding` (the Style menu's, with the chevron's room), `border` (1px solid divider), `border-radius` (unchanged), `background-color: var(--app-background)`. Every value is a token read. The comment above it was rewritten, because its "Only the corner" sentence would have been false.
- `app/src/styles/notebook.test.js`: test A pins the exact four-declaration list. It was red first (1 failed, 126 passed, saved in the scratch folder as red.txt). Test B, the every-width guard, was widened to cover border, padding and background in media blocks. B is a guard and was green at HEAD, not a red test.
- Commits: `23b5f0dc` (test, red) and `d4f1b6a5` (fix). Each touches one file.

The selector is unchanged. It reaches the two-or-more-batches menu only. The one-batch checkbox carries no `ink-field` class and the no-batch text is a span, so neither is reached (selectCount was 0 in the one-batch pen in all four runs).

## Background: which one and why

`background-color: var(--app-background)` was applied. It computes rgb(255, 255, 255), which is what Why and Version name compute, and what both Category menus carry. The Style menu itself is unfilled (rgba(0, 0, 0, 0)), but the first non-transparent ancestor of the From batch menu, before and after, and of the Style menu, is `DIV.shell` at rgb(255, 255, 255) in all four runs. So the two look the same today, and the menu stays filled if the pen's backdrop ever changes. It is a longhand because at (0,2,0) the `background` shorthand would reset app.css's chevron image. The chevron `background-image` reads the same before and after in all four runs.

## Before and after (1366 x 1024, matchMedia pointer checked in every run)

From batch menu, before then after; Why, Version name and Style are the same before and after.

| Run | Border colour | Background | Padding (t r b l) | Height | Why height | Version name | Style |
|---|---|---|---|---|---|---|---|
| webkit-fine | rgb(20,20,20) -> rgb(214,218,215) | transparent -> rgb(255,255,255) | 6 20 6 6 -> 8 20 8 10 | 34.25 -> 38.25 | 42 | 38.25 | 38.25 |
| webkit-coarse | same | same | same | 44 -> 44 | 42 | 44 | 44 |
| chrome-fine | same | same | same | 34.25 -> 38.25 | 42 | 38.25 | 38.25 |
| chrome-coarse | same | same | same | 44 -> 44 | 42 | 44 | 44 |

Unchanged on the menu in every run: border 1px, radius 10px, sans 15px (fine) or 16px (coarse), line-height 20.25px or 21.6px, colour rgb(31, 61, 122), width 548.703px.

The compare script (`compare.txt`) printed 34 DIFF lines, all on the From batch menu and all in the allowed set, and then `EXPECTED-ONLY` (exit 0): border-top-color, background-color, padding-top, padding-bottom, padding-left, fine-pointer height, the hover readings and the disabled border style, each equal to its target in the same run.

## Height against Why and Version name

| Run | Menu | Why | Menu minus Why | Version name | Style menu |
|---|---|---|---|---|---|
| webkit-fine | 38.25 | 42 | -3.75 | 38.25 | 38.25 |
| webkit-coarse | 44 | 42 | +2.00 | 44 | 44 |
| chrome-fine | 38.25 | 42 | -3.75 | 38.25 | 38.25 |
| chrome-coarse | 44 | 42 | +2.00 | 44 | 44 |

The original brief asked for the menu within 1px of Why; this plan does not meet that, by the orchestrator's confirmed choice. Why is 42px only because of its prose type (Georgia 16px on a 24px leading). The menu is level with Version name, the pen's one-line field, and with the Style menu, in every run. Reaching 42 at a fine pointer would need Why's prose metrics on the menu and would make it taller than Version name and every other menu in the app. At a coarse pointer the app's touch floor (`--touch-min`, 44px) sets the height and stays.

## Hover and disabled

- Before, fine pointer: on hover the border went to 2px and the box grew to 36.25px (from 34.25). After: hover keeps 1px and the height is 38.25, the same as at rest, as on the Style menu (hover 1px, 38.25). Both engines.
- Disabled, all four runs: before, the border was dashed. After, solid, as on the Style menu.
- Coarse runs have no hover reading (no hover on touch), only the disabled one.

## What still differs from Why and Version name

Left alone on purpose. Measured values (same in both engines unless noted):

| Property | From batch menu | Why | Version name |
|---|---|---|---|
| Text colour | rgb(31, 61, 122), pen blue | rgb(31, 61, 122), equal | rgb(20, 20, 20) ink, differs |
| Font family | sans | Georgia, differs | sans, equal |
| Font size | 15px fine, 16px coarse | 16px | 15px fine, 16px coarse, equal |
| Line-height | 20.25px fine, 21.6px coarse | 24px | equal |
| Padding right | 20px (chevron room) | 10px | 10px |
| Padding top and bottom | 8px | 8px | 8px fine; 10.2px coarse (its centring rule) |
| Height | 38.25 fine, 44 coarse | 42 | equal |

The text colour is Mark's look to decide: it matches Why but not Version name or the Style menu (ink). Copying the Style menu's 15px would have dropped the menu below the 16px touch size on the iPad, so the font size is not declared.

## The other controls

Why, Version name, the Style menu, the picker's Category menu, the Ingredients place's Category menu, the one-batch checkbox and its label are byte-identical before and after in all four runs (compared as full JSON including the focus ring reads for the selects).

## The one-batch state

In the one-batch pen, `select[aria-label="Cite a batch"]` count was 0 in all four runs. The checkbox reads 16 x 16, border 1px rgb(20, 20, 20), radius 0, and the label 15px, height 18 in WebKit and 17 in Chrome, identical before and after. Clicking the checkbox checks it (true before and after). It is `decide-field-strays-to-patch-now`'s and was not touched.

## Chevron and focus ring

The menu's `background-image` (chevron), `padding-right` (20px) and its outline while `.select-stop` has focus (solid, 2px, rgb(20, 20, 20), offset 2px) read the same before and after, in both engines and both pointers.

## Narrow widths

The rule is top-level (no media block), and test B guards that no media block sets the menu's border, padding, background or radius, so the menu and the fields agree at every width. No phone-width measurement was made, because phone work is deferred project-wide.

## Gates

- Full suite: 138 files, 4708 tests passing, the same count as at the start (two tests were rewritten, none added).
- Scratch build into `$TMPDIR/sprinkles-261128-g9l/dist-after` passed.
- `git diff --name-only 93f6d45e HEAD -- app` lists exactly `app/src/styles/notebook.css` and `app/src/styles/notebook.test.js`. `git status --short -- app` is empty.
- `app/dist/index.html` mtime is unchanged (1795815248) and the listener on 4173 is still PID 60649. No Vite server was started and no request left 127.0.0.1.

## Deviations from Plan

- The commit trailer names Claude Sonnet 5.5 (the session's attribution reminder), not the Opus 5.5 the plan text gave.
- This SUMMARY is not committed here: the orchestrator handles the docs commit, per the run's instructions.
- Otherwise none: the plan executed as written, and the Impeccable design hook raised no flags.

## For the orchestrator

- The bug row `bug-p12-from-batch-menu-square-corners` and telling Mark are the orchestrator's job; the executor has no Mark's List access.
- CSS-only, so no stored record changes.
- `app/dist` was not rebuilt, so Mark's preview on 4173 does not show the change until he builds.
- Scratch measurements (before.json, after.json, compare.txt, measure.mjs, red.txt) are in `/var/folders/rs/11f8grj17lz9xdsd6dn_xzpw0000gn/T/sprinkles-261128-g9l/`.

## Known Stubs

None.

## Self-Check: PASSED

- `23b5f0dc` and `d4f1b6a5` are ancestors of HEAD; both changed files exist.
