---
created: 2026-12-22T23:10:09.000Z
title: Reduce the print size, and remove the balance table when printing
area: ui
source: Mark, in the session (2026-12-22), and his Mark's List row of 2026-10-28 (xmbi8vzv6m91t5kf9t3p)
files:
  - app/src/styles/print.css
  - app/src/styles/tokens.css
  - app/src/ui/PrintSheetPages.jsx
---

## Problem

Mark: "reduce print size; font is too large. I believe that there is at least 1 other print todo"

Mark, 2026-10-28, on Mark's List: "remove balance table when printing recipe". Combined here at Mark's request, 2026-12-22. The combined row is xmbi8vzv6m91t5kf9t3p and stays parked, as he asked.

What prints today, read from print.css and tokens.css (2026-12-22). Safari prints one CSS px as 0.8 pt, Chrome as 0.75 pt, so the same page is about 7% larger from the iPad. The points are worked out, not measured on paper.

- Recipe name and log titles: 32px, 25.6 pt in Safari.
- Step lead-in: 16px, 12.8 pt.
- Ingredients table: 15px, 12 pt.
- Section headings: 14px, 11.2 pt.
- Smallest type: 12px, 9.6 pt.
- The Balance prints beside the ingredients table (PrintBalance in PrintSheetPages.jsx).

The design text sets 12px as the smallest printed type (.impeccable/design-full.md, print section). Mark approved the printed pages on sketch 010.

Other print items on Mark's List (none is about type size):

- "Add Print Options for Notebook" (7qvpxt0vpojqm3qia8zm, parked)
- "Print preview the recipe while editing a version" (todo-print-preview-while-editing)
- "Scale a recipe up, when saving or when printing" (todo-scale-recipe-up)
- "Build the Recipe book print format" (todo-recipe-book-print-format, parked)

## Solution

TBD. Open before any build:

- Which pages: the Sheet only, or the Batch log and Tasting log too. The logs need room to write by hand.
- How much smaller, chosen from test prints on paper rather than on screen.
- Whether the 12px floor stands.

Smaller type and a page without the Balance both move the page breaks, so the page fit has to be checked again in Safari and Chrome.
