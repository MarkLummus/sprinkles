---
sketch: 018
name: control-library
question: "What does every control in the v2.1 library look like in every state, in the App look and, where a Sheet uses it, in the Sheet look, drawn once so every v2.1 page is made from the same pieces?"
winner: "Approved by Mark 2026-11-29 (look-v21-control-library-settled; decide-v21-lib-sheet-link-and-fold-states, with the decide-v21-lib-... rows of the same day): the four boards as drawn. One question stays open for Phase 13 planning: the fallback corner (see Open)."
tags: [controls, states, design-system, tokens, focus-ring, component-library, phase-13]
---

# 018 the v2.1 control library

**Approved by Mark, 2026-11-29.** v2.1 design round 1 (COMP-02): the whole control library in one pass, 24 controls with their states, at 1366 only. This is the acceptance target for Phase 13 (the component library) and the source every later v2.1 round composes its pages from.

Authority: these boards, CSS included. Conformance is the board and the built app side by side in a browser, never prose or a test count. `CONTRACT.md` names what the boards hold. A library board draws the library's control, not what the app happens to draw today; a panel tagged "as built" is there for comparison, or because the piece is not changed in v2.1, and its section says which.

Nothing here is device-verified. The boards were measured in Playwright WebKit and in Chrome at 1366 with a coarse pointer, as plain pages, not inside the canvas and not on the iPad.

## What is here

Canvas page "v2.1 control library" (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#page-49a86ed89356; canvas version 606, 1795989095-1a41). Made by `canvas-generators/controls.py`; snapshot by `snapshot018.py`, taken as served. The inventory and every answer: `.planning/notes/2026-11-29-v21-control-inventory-draft.md`.

| File | Canvas board | What it draws |
|------|--------------|---------------|
| `actions-and-places.html` | `LIB_Actions` | Button (Filled, Outline, Word), Link (Standalone, Inline, Back), the Place as built, the Bar status item with its five Status marks, the Round Ring Rule, and the table "Tokens to add in Phase 13". |
| `form-controls.html` | `LIB_Forms` | Field, Text field (text, number with unit, date), Prose field, Menu, Checkbox, Radio, Segmented, Axis mark, Chip toggle. Designed, not built in v2.1 (roadmap decision 17). |
| `page-pieces.html` | `LIB_Pieces` | Heading, State block, In-place choice, Entry row, State panel, Result line, Page notice as built, Fold row in the App look, Reading layout, Announcer. |
| `sheet-looks.html` | `LIB_Sheet` | What was measured on the read Sheet and in print, and the three Sheet looks that leaves: Link, Fold row, Heading. |

Every state is a still drawing beside the others (the canvas ignores real hover and the `hidden` attribute; closed content is left out of the markup). Purple words are notes and are not in the app.

## Decisions

Every decision of this round. All are Mark's, on 2026-11-29, in chat or on Mark's List; the row is named where there is one.

| # | Decision | Decided by |
|---|----------|------------|
| 1 | Each control is a shared component that owns its look; its only switch is Sheet or App. The App look is complete; the Sheet look is drawn only where a Sheet uses the control. The library is used on new pages only; no existing destination is swapped in v2.1 (COMP-01, COMP-02, COMP-04). | Mark, 2026-11-29 |
| 2 | The whole library is designed in one pass, before the first screen phase is planned (roadmap decision 15). Phase 13 builds only the controls v2.1 uses; the rest are designed and stay unbuilt (roadmap decision 17). Boards at 1366 only. | Mark, 2026-11-29 |
| 3 | One App field look: white, 1px divider border, 10px radius, 10px padding (inventory decision 1). | Mark, 2026-11-29 |
| 4 | Segmented options are joined; Axis mark follows (inventory decision 2). | Mark, 2026-11-29 |
| 5 | The Prose field is always boxed in the App (inventory decision 3). | Mark, 2026-11-29 |
| 6 | The editors' paper column is all App look. The Sheet look is drawn only for the read Sheet and print (inventory decision 4). Measured for the boards: no button and no underlined word stands on a read Sheet, and print has no controls, so the Sheet look is Link, Fold row and Heading only. | Mark, 2026-11-29 |
| 7 | The App checkbox and the chip's box are one drawing: grey border, 4px corner, app-blue tick. The Filled button has one look, with the blue border; Record batch keeps its grey border until its page is swapped (inventory decision 5). | Mark, 2026-11-29 |
| 8 | No disabled state in the library, in either look. A control that cannot act says so in words, or shows busy (inventory decision 6). | Mark, 2026-11-29 |
| 9 | Hover and pressed in the App: weight where there is a line (border 1 to 2px, underline 1 to 1.5px, pressed underline 2px), surface where there is none (Filled goes to a darker blue; Place and the Bar status item take the subtle surface). Pressed shows on every pointer. Busy is the pressed look with the label changed. One new colour, `--app-blue-pressed` `#1163bc` (`decide-v21-lib-hover-pressed`). | Mark, 2026-11-29 |
| 10 | Place is listed and drawn from the shell as built, on the Bar status item's board. It is not built in v2.1 (inventory decision 8). | Mark, 2026-11-29 |
| 11 | Announcements are polite only (inventory decision 9). | Mark, 2026-11-29 |
| 12 | Button is Filled, Outline and Word. A Button does something here and a Link goes somewhere, whatever it looks like. A word never does something that cannot be taken back; that takes a box (inventory decision 10, Sid's recommendation, accepted). | Mark, 2026-11-29 |
| 13 | The Word's one drawing: blue companion, 14/600, underline 1px, 2px off, 44px hit area. The Standalone link is drawn the same (`decide-v21-lib-word-drawing`). | Mark, 2026-11-29 |
| 14 | Clear on an Entry row is the Word, so the Word is built in v2.1. Clear puts a notice away; if Clear ever deletes a record it must become a box (`decide-v21-lib-entry-row-clear`). | Mark, 2026-11-29 |
| 15 | The built bar tools Search, Import and Export take the library's hover and pressed when the status item lands in Phase 17. A named exception to COMP-04 (`decide-v21-lib-bar-tools-hover`). | Mark, 2026-11-29 |
| 16 | Typed words in an App field are App ink (`decide-v21-lib-field-text-colour`). | Mark, 2026-11-29 |
| 17 | One 16px box for the checkbox, the chip's box and the radio dot (`decide-v21-lib-box-size`). | Mark, 2026-11-29 |
| 18 | The focus ring on a word or a link: rounded, with room. A 4px corner and 4px room each side inside the ring, so the ring stands 6px off the letters; words and links in a row stand 20px apart (`decide-v21-lib-focus-ring-on-words`, `decide-v21-lib-word-ring-room`). | Mark, 2026-11-29 |
| 19 | The Round Ring Rule: in the App look every focus ring has rounded corners, on every control, the Fold row included. The library forces it; it is not a per-control choice ("the design should force round corners on focus rings in the App look"). | Mark, 2026-11-29, in chat |
| 20 | The one exception to the rule: a Segmented option and an Axis mark stop keep the ring of their own joined shape, rounded on the outer corners of the end options and square where options meet. | Mark, 2026-11-29, in chat |
| 21 | The Sheet look is outside the rule: its focus ring stays square ("I'm ok with the Sheet having different focus rings since it is more square anyway"). | Mark, 2026-11-29, in chat |
| 22 | The ring on a link inside a sentence sits on the link, 0px off; inline links only (`decide-v21-lib-inline-link-ring`). | Mark, 2026-11-29 |
| 23 | The Invalid look of fields and groups, as drawn: the control's border goes to 2px ink, the message stands in the hint's place in ink, a checkbox's box takes the 2px ink border, a group says it in its message only, and nothing is red (`look-v21-control-library-settled`, "approve"). | Mark, 2026-11-29 |
| 24 | The Sheet-look link takes hover (underline 1.5px), pressed (underline 2px) and Current (bold ink, no underline, not a link). Both fold rows, App and Sheet, take hover (the control word's underline 1.5px) and pressed (2px). As drawn (`decide-v21-lib-sheet-link-and-fold-states`, "As drawn on the boards"). | Mark, 2026-11-29 |
| 25 | The four boards are approved (`look-v21-control-library-settled`, "approve"). | Mark, 2026-11-29 |

## Open

- **The fallback corner (for Phase 13 planning; not decided).** Sid proposed that the library's one focus rule also set the word corner at no weight, `:where(:focus-visible) { border-radius: var(--app-radius-word) }` in the App look, so a new component that forgets its corner still gets a rounded ring. It was never drawn or tested. As written it would round a middle Segmented option and an Axis mark stop, which breaks decision 20. Planning settles it: the two excepted controls opt out, or the fallback goes. The Round Ring Rule does not depend on it. `actions-and-places.html` names it as open in the rule's box.
- The words on `page-pieces.html` are the surfaces brief's proposed words; the board fixes the pieces, not the wording. "This device" is a working name.

## The ring sweep (measured, both engines)

`canvas-generators/controls-ring-sweep.mjs` lists every focus ring drawn on the four boards with the computed corner of the element it is drawn on (`controls-ring-sweep.json`). Run 2026-11-29 on the approved boards, Playwright WebKit and Chrome, 1366, coarse pointer. Both engines gave the same corner on every row.

| Board | Rings | Corners, WebKit and Chrome |
|-------|-------|----------------------------|
| LIB_Actions (App) | 16 | 10px on 6 (Filled, Outline twice, Place, Bar status item twice); 4px on 10 (the Word, links, the inline link, Back) |
| LIB_Forms (App) | 16 | 10px on 6 (text, figure, date, prose, menu twice); 4px on 6 (checkbox, radio, chip, two each); the 4 excepted: a first option `10px 0px 0px 10px` twice (Segmented, Axis mark), a middle option `0px` twice |
| LIB_Pieces (App) | 8 | 4px on 7 (focused headings, the entry row's link); 10px on 1 (the Fold row) |
| LIB_Sheet (Sheet) | 3 | 0px on 3 (the built link, the library's Sheet-look link, the Sheet fold row) |

40 App-look rings in each engine; 4 are the excepted Segmented and Axis mark; of the other 36, none has a corner under 4px. The 3 Sheet rings are square. Not device-verified.

## Not verified

- Nothing on the iPad or any device.
- The boards inside the canvas page itself (they were opened as plain pages).
- In Chrome the date field's calendar button is cut off at 120 wide; the iPad's own date control was not seen.
- The Bar status item is first in the bar's tools, so first in Tab order ahead of Search; that needs a Tab-walk on the iPad when it is built.
