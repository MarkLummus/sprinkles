---
sketch: 018
name: control-library
question: "What does every control in the v2.1 library look like in every state, in the App look and, where a Sheet uses it, in the Sheet look, drawn once so every v2.1 page is made from the same pieces?"
winner: "Approved by Mark 2026-11-29 (look-v21-control-library-settled; decide-v21-lib-sheet-link-and-fold-states, with the decide-v21-lib-... rows of the same day): the four boards as drawn. Five fixes from the critique review were made the same day on his word (decisions 26 to 30). On 2026-11-30 he answered the two questions of that review (decisions 31 and 32: the exclamation mark leads every field error; the Word's 44px target is a hit area behind the word) and approved the design record (decision 33). On 2026-11-30 he also decided that the Word is ink and links stay blue (decision 37), and approved the Reading layout amendment design round 2 needed (decisions 38 to 40: a space between paragraphs, the Steps piece, room under the focused Page title; in chat). One question is open: the fallback corner (see Open). On 2026-12-13 he approved the Bar list (decision 45, on round-4-bar-list.html; look-p17-tools-list-option-c). On 2026-12-15 he approved the State panel's fifth variant, for an address with no page (decision 46, on round-4-no-page-panel.html; look-unknown-address-page, Done with no note), and the State block in a narrow column (decision 47, on round-4-narrow-state-block.html; look-state-block-narrow-column, 'approve'). On 2026-12-28 he approved an Entry row that holds more under its line (decision 49, on sketch 022's draft-version-gone.html; look-p18-draft-version-gone)."
tags: [controls, states, design-system, tokens, focus-ring, component-library, phase-13]
---

# 018 the v2.1 control library

**Approved by Mark, 2026-11-29.** v2.1 design round 1 (COMP-02): the whole control library in one pass, 24 controls with their states, at 1366 only. This is the acceptance target for Phase 13 (the component library) and the source every later v2.1 round composes its pages from.

Authority: these boards, CSS included. Conformance is the board and the built app side by side in a browser, never prose or a test count. `CONTRACT.md` names what the boards hold. A library board draws the library's control, not what the app happens to draw today; a panel tagged "as built" is there for comparison, or because the piece is not changed in v2.1, and its section says which.

Nothing here is device-verified. The boards were measured in Playwright WebKit and in Chrome at 1366 with a coarse pointer, as plain pages, not inside the canvas and not on the iPad.

## What is here

Canvas page "v2.1 control library" (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#page-49a86ed89356; `page-pieces.html` snapshotted at canvas version 625, 1796096534-3d7b, read 2026-11-30, with decisions 38 to 40 drawn on `LIB_Pieces2` and approved; the other three files at version 620, 1796079271-ec75, read 2026-11-30, with decision 37 drawn and the boards split; snapshotted before at version 610, 1796070504-df15, with decisions 34 to 36 drawn, at version 608, 1796005553-d766, at version 607, 1795998868-116d, and first at version 606, 1795989095-1a41). Made by `canvas-generators/controls.py`; snapshot by `snapshot018.py`, taken as served. Run the generator with `SPRINKLES_STYLES` pinned to `app/src/styles` at `da2d8301`, the styles the boards were drawn against: Phase 13 adds the proposed tokens to the live `tokens.css`, so the live folder no longer gives the served boards byte for byte (the header of `controls.py` says how). The inventory and every answer: `.planning/notes/2026-11-29-v21-control-inventory-draft.md`.

| File | Canvas board | What it draws |
|------|--------------|---------------|
| `actions-and-places.html` | `LIB_Actions`, then `LIB_Actions2` from the Bar status item on | Button (Filled, Outline, Word), Link (Standalone, Inline, Back), the Place as built, the Bar status item with its five Status marks, the Round Ring Rule, and the table "Tokens to add in Phase 13". |
| `form-controls.html` | `LIB_Forms` | Field, Text field (text, number with unit, date), Prose field, Menu, Checkbox, Radio, Segmented, Axis mark, Chip toggle. Designed, not built in v2.1 (roadmap decision 17). |
| `page-pieces.html` | `LIB_Pieces`, then `LIB_Pieces2` from the State panel on | Heading, State block, In-place choice, Entry row, State panel, Result line, Page notice as built, Fold row in the App look, Reading layout, Announcer. |
| `sheet-looks.html` | `LIB_Sheet` | What was measured on the read Sheet and in print, and the three Sheet looks that leaves: Link, Fold row, Heading. |
| `round-3-amendment.html` | `R3_Library` (page "v2.1 round 3: offline shell"; https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-7a49094db853) | The round 3 amendment, decisions 41 to 43: the Bar button in its states, with its icon and beside the built tools; a titled block in a Reading layout, before and after; arriving at a section. Snapshotted at canvas version 1796504036-7d21, read 2026-12-05, by `snapshot020.py`, taken as served; snapshotted again at canvas version 1797295702-9374, read 2026-12-15, with the sample step's new words (decision 48); and again at canvas version 1797999805-fc5d, read 2026-12-22, when the sample took the Home Screen advice's new sentence and step (approved by Mark 2026-12-22; sketch 020 holds the words). No library rule changed. A board of its own, not joined into the four files above. |
| `round-4-amendment.html` | `R4_Library` (page "v2.1 round 4: sync in the bar"; https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-09736d417de8) | The round 4 amendment, decision 44: a Reading layout with no date line, as built (for comparison) and proposed. Snapshotted at canvas version 1797128168-c59d, read 2026-12-13, by `snapshot021.py`, taken as served. A board of its own, not joined into the four files above. |
| `round-4-bar-list.html` | `R4_ToolsList` (page "v2.1 round 4: sync in the bar"; https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-d48f96b19d4f) | The second round 4 amendment, decision 45: the Bar list, "Tools" holding Search, Import and Export, in every state, with how it opens and closes, the Tab path, what a screen reader hears, and its CSS and markup. Snapshotted at canvas version 1797131334-25d0, read 2026-12-13, by `snapshot021.py`, taken as served. A board of its own, not joined into the four files above. |
| `round-4-no-page-panel.html` | `R4_PanelNoPage` (page "v2.1 round 4: sync in the bar"; https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-747cd316b88a) | The third round 4 amendment, decision 46: the State panel's fifth variant, "No page", on arrival and at rest, with its link pressed and focused. Snapshotted at canvas version 1797295702-9374, read 2026-12-15, by `snapshot021.py`, taken as served. A board of its own, not joined into the four files above. |
| `round-4-narrow-state-block.html` | `R4_BlockNarrow` (page "v2.1 round 4: sync in the bar"; https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-3d959fbaac2e) | The fourth round 4 amendment, decision 47: the State block in a column of 638, 560 and 335, with and without an action, beside the block as built in a column of 560, and the rule as `StateBlock.css` would carry it. Snapshotted at canvas version 1797295702-9374, read 2026-12-15, by `snapshot021.py`, taken as served. A board of its own, not joined into the four files above. |

The canvas keeps a board at most 8000px tall and a board title at most 120 characters, and cuts the rest without saying (seen 2026-11-30 in the live `project/canvas.json`: `LIB_Actions` and `LIB_Pieces` stood at 8000 though they measured 8322 and 9764, so the tokens table and the last 1764px of the pieces were cut on the canvas). So since 2026-11-30 the canvas holds six boards for the four files: the second part of board 1 and of board 3 each stands below the first. Each board keeps its sections in one `div.lb-part`; a second part's names the board it continues and the joined file's height, and `snapshot018.py` joins the two back into one file, with the sections and cells in the order they had. The sketch files are whole; only the canvas shows them in parts. `controls.py` stops if a board measures over 8000 or a title reaches 120 characters.

Every state is a still drawing beside the others (the canvas ignores real hover and the `hidden` attribute; closed content is left out of the markup). Purple words are notes and are not in the app. No panel is tagged "proposed · open" any longer: the two questions that carried the tag were answered on 2026-11-30 and their option panels are gone.

## Decisions

Every decision of this round. All are Mark's, on 2026-11-29 (31 to 37 on 2026-11-30), in chat or on Mark's List; the row is named where there is one.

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
| 26 | The sample error on the Version field reads "Enter a version name." (it read "Enter a version."), on the Text field and on the Prose field. From the critique of 2026-11-28, finding 4. | Mark, 2026-11-29, in chat |
| 27 | The "Required" hint shows only while the field is empty; it goes once the field is filled. | Mark, 2026-11-29, in chat |
| 28 | No field without a visible caption. A step field is a Field like any other; nothing new is drawn for it. | Mark, 2026-11-29, in chat |
| 29 | The Fold row's heading-with-button markup on the boards was the build's and is not the target. The library's Fold row must not read out its heading and its button as one string ("BatchHide"). Drawn: the library's markup keeps the label, the control word and the slot apart in the text with a space, and looks the same (see "The review fixes, measured"). The panels tagged "as built" keep the build's markup. | Mark, 2026-11-29, in chat |
| 30 | On arrival at a new page the Page title takes focus. A heading takes focus only when the app puts it there: on arrival, or after an action. For pages new in v2.1; built pages are tracked by `bug-keyboard-focus-and-structure-holes-v2`. Drawn: a focused Page title on `page-pieces.html`. | Mark, 2026-11-29, in chat |
| 31 | The exclamation mark leads. The library's exclamation Status mark stands before every field error, the message of a Radio or Segmented group too (`decide-v21-lib-error-leading-mark`, "Exclamation mark leads"). It adds to decision 23: border, message place and weight stay; nothing is red. Drawn: every error message on `form-controls.html` carries the mark; the option panels are gone and the "no mark" drawing is not a target. | Mark, 2026-11-30 |
| 32 | The Word gets its 44px target from a hit area behind the word: an unseen box, 44 tall and at least 44 wide, centred on the word, takes the tap (`decide-v21-lib-word-hit-area`, "Hit area behind the word"). The word's box, its focus ring, its row and any caption line stay as approved; nothing drawn changes. It settles how decision 13's "44px hit area" is made. Drawn: the rule is in the Word's own CSS (`.sc-link--word::after`) on every board; the option panels are gone. | Mark, 2026-11-30 |
| 33 | The design record is approved, with no note (`look-v21-control-library-design-record`, "Approve"). So the "Required" hint stays as drawn: it shows only while the field is empty and takes 20.8px, and what stands under the field moves when the first letter is typed. | Mark, 2026-11-30 |
| 34 | The Outline button's label, pressed and busy, takes the pressed blue `--app-blue-pressed` (5.38:1 on the subtle surface; it was 4.12:1). No new colour (`decide-p13-outline-pressed-label-contrast`, "darker-label"; Phase 13 UI review, finding 1). | Mark, 2026-11-30 |
| 35 | Every App-look link except Inline gets the same 44px tap area as the Word (decision 32): the Standalone link, the Back link and the Entry row's link among them (`decide-p13-link-hit-area`, "all-app-links"; Phase 13 UI review, finding 2). | Mark, 2026-11-30 |
| 36 | Escape closes the In-place choice as Cancel does and puts focus back on the button that opened it, as the app's own in-place choosers do (`decide-p13-in-place-choice-escape`, "escape-closes"; Phase 13 state machine audit, item 3). Escape acts only while focus is inside the choice (its question or its buttons); with focus moved back out, Escape leaves it open (`decide-p13-escape-with-focus-outside-choice`, "inside-only", Mark 2026-12-01). | Mark, 2026-11-30 |
| 37 | The Word is ink; links stay blue. Size, weight, underline, states, focus ring and the 44px tap area stay as drawn. Decision 13 restated: the Word's one drawing is App ink (`--app-text`), 14/600, underline 1px, 2px off, 44px hit area; the Standalone link is the same drawing in the blue companion (`decide-v21-lib-word-vs-link-look`, "Word in ink, links stay blue"). Drawn: one rule, `.sc-link--word { color: var(--app-text) }`, on every board. | Mark, 2026-11-30 |

### Decisions 38 to 40: the Reading layout amendment (design round 2; 14-CONTEXT D-19)

Proposed 2026-11-30 and approved by Mark the same day, in chat. Drawn on `LIB_Pieces2`, section "Reading layout · amendment, approved by Mark 2026-11-30", beside the library before the amendment; the target panels carry the tag "approved 2026-11-30", the "before the amendment" panels are for comparison only. The Reading layout panel above it is drawn with decision 40 too. Every value reads an existing token: no new token. Built as Phase 14's first plan, before the policy page (sketch 019). The rules: `canvas-generators/libamend.py` (drawn inside `.sc-amended`); measured by `libamend-measure.mjs` (WebKit and Chrome, 1366, coarse; not device-verified). `page-pieces.html` re-snapshotted at canvas version 625; `LIB_Pieces` was republished with the amendment's CSS (its content unchanged), since the joined file takes its stylesheet.

| # | Decision | Decided by |
|---|----------|--------|
| 38 | A space between blocks in a Reading layout: a Body paragraph after a Body paragraph, and a Steps list before or after one, stand 12px apart (`--gap-s`). A section heading keeps 32 above and 6 under, so the heading holds to its first paragraph (6), paragraphs stay one section (12), the next section stands apart (32); the line gap inside a paragraph is 7.5. As built they touch (0px). In `ReadingLayout.css`. | Approved by Mark, 2026-11-30 (in chat) |
| 39 | A new piece, Steps: numbered steps followed in order. `ol.sc-steps` with `role="list"` (WebKit drops the list role once the marker is gone); each `li.sc-step` a grid of the number (`span.sc-step__n`, aria-hidden, Body size, 600, tabular figures, App ink) and a Body paragraph, the number on the words' first baseline (measured 0px apart), 12px (`--gap-s`) before the words; an optional lead in 600 (`span.sc-step__lead`), the step's name. Steps 12px apart; the list keeps the 65ch measure (font size set on the list, so its `ch` is Body's). The recipe method step's grammar (`.method-step`) at App body size. Not a control: Rest only; a link inside a step is the Inline link. New `Steps.jsx` and `Steps.css`. | Approved by Mark, 2026-11-30 (in chat) |
| 40 | Room under the focused Page title in a Reading layout: the title keeps 6px (`--gap-xs`) under it, not 2px (`--gap-hair`), at rest as when focused, so the date never moves when focus arrives. Measured: as built the ring stood 2px into the date line's box, 1.7px above its letters (0.8 in Chrome); proposed it stands 2px clear of the box, 5.7px above the letters (4.8 in Chrome). The date line sits 4px lower at rest. In `ReadingLayout.css`. | Approved by Mark, 2026-11-30 (in chat) |

## Decisions 41 to 43 (design round 3; approved by Mark 2026-12-05)

Drawn 2026-12-05 on the canvas board `R3_Library` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-7a49094db853), page "v2.1 round 3: offline shell", for Phase 15 (15-CONTEXT, "Carried forward": a gap goes back to the library first). Approved by Mark 2026-12-05 on `look-p15-round3-offline-shell` ("looks good"); 15-CONTEXT D-15. Rules in `canvas-generators/p15.py` (`BARBTN_CSS`, `READ_CSS`); measured by `p15-measure.mjs` (WebKit and Chrome, 1366, coarse; not device-verified). Snapshotted 2026-12-05 as `round-3-amendment.html` (canvas version 1796504036-7d21; `snapshot020.py`, taken as served; `p15.py` regenerates it byte for byte). Unlike decisions 38 to 40, the amendment is not drawn onto the `LIB_` boards: it stands on a board of its own, so the four library files are unchanged and this file is the authority for 41 to 43. The board was drawn before the approval and still says "proposed" and "Not approved"; its panels tagged "proposed" are the targets, and "Before the amendment" is for comparison only. The screens that use it are sketch 020.

| # | Decision (approved by Mark, 2026-12-05) |
|---|----------|
| 41 | **Bar button.** Update (Phase 15's new-build offer) is an action, and the Bar status item is a link, so the bar needs a button: the status item's drawing as `button.sc-ring.sc-barbtn` (a 20px icon in the shell's icon grammar, words 14/400 App ink, 12 by 20 padding, 10 radius, 44 tall, no border, no fill), the look Import and Export already have. States: rest, hover (fine pointer, subtle surface), pressed (`--app-surface-pressed`), focus (ink ring, 10px corner), busy (pressed held, label changed). No disabled, no current. A new icon: a circle with an arrow at its end. Placed first in the bar's tools, left of Search; in Phase 17 the status item stands left of it. Tab order: Places, Sprinkles, (status item), Update, Search, Import, Export. Brings decision 15 (library hover and pressed on Search, Import and Export) forward from Phase 17 to Phase 15. New `BarButton.jsx` and `BarButton.css`; no new token. |
| 42 | **A titled block in a Reading layout.** A Result line's Advice (Block heading over Body) stands 20px (`--gap-m`) below a paragraph, a Steps list or another titled block; what follows it stands 12px (`--gap-s`). As built it touches the paragraph above (0px). In `ReadingLayout.css`; no new token. |
| 43 | **Arriving at a section.** When a link names a section of a Reading layout page, that section's heading takes focus on arrival in place of the Page title (decision 30), and the page scrolls to it. The heading is still never a Tab stop. |

## Decision 44 (design round 4; approved by Mark 2026-12-13)

Drawn 2026-12-12 on the canvas board `R4_Library` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-09736d417de8), page "v2.1 round 4: sync in the bar", for Phase 16: the one library gap Part A met (a gap goes back to the library first). Approved by Mark 2026-12-13 on `look-p16-round4-part-a` (Done, no note). Rule in `canvas-generators/p16.py` (`LIB44_CSS`, drawn inside `.sc-read--undated`); measured by `p16-measure.mjs` (WebKit and Chrome, 1366, coarse; not device-verified). Snapshotted 2026-12-13 as `round-4-amendment.html` (canvas version 1797128168-c59d; `snapshot021.py`, taken as served; `p16.py` regenerates it byte for byte). Like 41 to 43 it stands on a board of its own, so the four library files are unchanged and this file is the authority for 44. The board was drawn before the approval and still says "proposed" and "Not approved"; its panel "Proposed" is the target, and "As built, with an empty date line" is for comparison only. The page that uses it is This device (sketch 021).

| # | Decision (approved by Mark, 2026-12-13) |
|---|----------|
| 44 | **A Reading layout with no date.** The status item leads to a page of its own, This device, and that page has no date to show; the Reading layout always draws its date line. With no date the line is left out of the markup, and what follows the Page title stands 20px below it (`--gap-m`). Nothing else changes. In `ReadingLayout.css`; existing tokens only. Drawn as `.sc-read--undated .sc-h1 + * { margin-top: var(--gap-m) }`. Measured: the title to the State block 20px (as built, with an empty date line, 32px), WebKit and Chrome alike. Built before the page that needs it. |

## Decision 45 (design round 4, option C; approved by Mark 2026-12-13)

Drawn 2026-12-13 on the canvas board `R4_ToolsList` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-d48f96b19d4f), page "v2.1 round 4: sync in the bar", for option C of `decide-p17-bar-724-to-1099` (a gap goes back to the library first). Approved by Mark 2026-12-13 on `look-p17-tools-list-option-c` (Done, no note) and confirmed in chat at Phase 16 planning, where Phase 16 took the build (16-CONTEXT D-09). Rules in `canvas-generators/p16c.py` (`BARLIST_CSS`); measured by `p16c-measure.mjs` (WebKit and Chrome, 1366, coarse; not device-verified). Snapshotted 2026-12-13 as `round-4-bar-list.html` (canvas version 1797131334-25d0; `snapshot021.py`, taken as served; `p16c.py` regenerates it byte for byte). Like 41 to 44 it stands on a board of its own, so the four library files are unchanged and this file is the authority for 45. The board was drawn before the approval and still says "proposed", "Not approved" and "for Mark's look"; every panel on it is the target. The bar that uses it is sketch 021's `tools-from-724-to-1099.html`.

| # | Decision (approved by Mark, 2026-12-13) |
|---|----------|
| 45 | **Bar list.** A Bar button (decision 41) that opens a list of bar tools under it: "Tools" holds Search, Import and Export. A disclosure, not an app menu: the button says whether it is open (`aria-expanded`), and the list is a plain list of a link (Search) and two buttons (Import, Export) that Tab walks in order. No arrow keys, no native menu. App look only; it never prints. New `BarList.jsx` and `BarList.css`; existing tokens only, no new token, no shadow, no scrim. **The button**: the Bar button with a three-line icon; rest, hover (fine pointer only, subtle surface), pressed (the pressed surface), focus (ink ring, 10px corner), open (the pressed look held, words kept). Never current, as More's summary is not; no busy. **The list**: `ul.sc-barlist__list` with `role="list"`, 6 below the bar's foot, its right edge on the button's, on the App ground with a hairline and the 10px corner, padding 6; at least the button's width. Closed, it is left out of the markup (not hidden) and the button carries no `aria-controls`. **A row** (`.sc-ring.sc-baritem`): the Bar button's drawing at the list's width, 44 tall, icon then words, 14/400; rest, hover (fine pointer only, subtle surface), pressed (the pressed surface), focus (ink ring, standing 2px inside the list's edge), and current: on the Search page Search carries `aria-current="page"` and the subtle surface, its words keeping 400 so the list keeps its width. **Keys**: Enter, Space or a tap on Tools opens it and focus stays on Tools; Tab then goes to Search, Import, Export, and once more on to the page, and the list closes; Shift+Tab from Search goes back to Tools and the list stays open; Shift+Tab from Tools goes to Update and the list closes; Escape, with focus on Tools or in the list, closes it with focus on Tools (as the In-place choice, decision 36); a tap outside closes it, focus going where the tap puts it, or to Tools if it was in the list and the tap lands on nothing that takes focus; Tools pressed again closes it, focus on Tools. **Choosing a row**: Search goes to Search and the list closes, focus as the Search page's own arrival; Import closes the list before the file picker opens, and focus is on Tools once the picker is closed (if the file is refused, the Import error panel opens where the list stood and its Close puts focus back on Tools); Export hands the file, the list closes, focus on Tools. The hidden file input keeps tabindex -1 and stays outside the list. Every stop carries a literal tabindex 0 (D-19) and no focus is moved by script on opening. Nothing is announced on opening beyond the button's own state: no live region. The caller passes the words, the icon name and the rows, never a class or a style (COMP-01); the library gains four icon names: tools (three lines), search, import and export (the shell's own drawings). Measured, WebKit (Chrome): Tools 100.2 by 44 (98.7 by 44); each row 111 by 44 (109.8 by 44); the list 125 by 146 (123.8 by 146), its top 6px below the bar's foot, its right edge on Tools'; Tools' ring 2px ink, 2px off, corner 10px; every box keeps its size in every state. Built and shown on `/components` before the bar uses it. |

## Decisions 46 and 47 (design round 4; approved by Mark 2026-12-15)

Drawn 2026-12-14 on the canvas boards `R4_PanelNoPage` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-747cd316b88a) and `R4_BlockNarrow` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-3d959fbaac2e), page "v2.1 round 4: sync in the bar", after Phase 16 (a gap goes back to the library first). Approved by Mark 2026-12-15: 46 on `look-unknown-address-page`, where he pressed Done with no note, so the board is taken as approved as drawn; 47 on `look-state-block-narrow-column`, with the note "approve". Rules in `canvas-generators/p16e.py` (`LIB47_CSS`; 46 needs none); measured by `p16e-measure.mjs` into `p16e-measure.json` (WebKit and the installed Chrome, 1366 x 1024, coarse, the narrow rules forced in; taken 2026-12-15T00:46Z; not device-verified). Snapshotted 2026-12-15 as `round-4-no-page-panel.html` and `round-4-narrow-state-block.html` (canvas version 1797295702-9374; `snapshot021.py`, taken as served; each equals what `p16e.py` generates, byte for byte). Neither board was redrawn after the approval, so both still say "proposed" and "Not approved": read those as history. In each file the whole board is on line 2375 and its CSS on lines 10 to 2372. `CONTRACT.md` sections 10 and 11.

| # | Decision (approved by Mark, 2026-12-15) |
|---|----------|
| 46 | **State panel, a fifth variant: no page.** For an address the router has no page for: the Page title, one line of Body, and one Standalone link in the panel's Actions. No count and no button, since nothing can be tried again. The panel is the built one: `div.sc-panel` holding `h1.sc-h1` (`tabindex="-1"`, focused on arrival, decision 30), `p.sc-body`, and `div.sc-acts` with `a.sc-ring.sc-link` (`data-look="app"`, `tabindex="0"`). No new CSS, no new token, no new prop: `StatePanel.jsx` already takes a title, a line and actions, and the link is `TextLink`. What changes is the library's own account of the piece (five variants, not four) and `/components`, which shows the fifth with the other four. Unlike the four variants of Getting your copy, it stands under the whole bar as built, with Places, the status item and the tools, because the device has its copy. Words on the board (sketch 021 decision 10): "Page not found", "Sprinkles has no page at this address.", "Home". Measured at 600 wide: the title 34/800, the line 15/400, the link 47.8 by 18.2 (47.7 by 18.2 in Chrome), 20 under the line; the panel 600 by 239.8. **Phase 16: built before the page that needs it (sketch 021, `address-not-found.html`), by a quick task.** |
| 47 | **The State block in a narrow column.** Under 724 (at 723.98, a cut the build already has) the block is as wide as its column and never wider than 640 (`--app-col-page`), and its action stands under the words, at the words' left edge, at every width under 724. From 724 up nothing changes: 640 wide, the action to the right of the words. The mark, the lead, the line, the Result line, the padding, the border and the corner are as built; existing tokens only. In `StateBlock.css`: `@media (max-width: 723.98px) { .sc-state { width: auto; max-width: var(--app-col-page); display: grid; grid-template-columns: auto minmax(0, 1fr); row-gap: var(--gap-s); } .sc-state > .sc-btn { grid-column: 2; justify-self: start; } }`. Measured: as built 640 by 98.7 in a column of 560, 80 past it (on the build the page is 660 wide in a window of 600, 507 or 375 and scrolls sideways); with the rule 638 by 154.7 in a column of 638, 560 by 154.7 at 560, 335 by 154.7 at 335; the action 107.9 by 44 (108.1 by 44 in Chrome), its left edge 0 from the words'; with no action 335 by 143.7 at 335. Known and left alone: from 724 to 735 the page's column is 628 to 639 wide and the block, at 640, stands up to 12 into the page's right gutter. **Phase 17's: built before This device shows under 724 (sketch 021 decisions 11 to 13). No build follows now.** |

## Decision 48 (2026-12-15): the sample step on `round-3-amendment.html` names Tools

No library rule changes. Row `decide-privacy-tools-words-go` (source `todo-privacy-tools-words`); Mark's answer: "Build it: the two sentences name Tools". `round-3-amendment.html` shows a titled block in a Reading layout (decision 42) with the Home Screen advice's first step as its sample, in two panels, "Before the amendment" and "Proposed". That step's words are now "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." (sketch 020 holds the words). Redrawn by `p15.py` (`ADV_STEPS`), republished and snapshotted as served at canvas version 1797295702-9374 by `snapshot020.py`; the served board equals what `p15.py` generates, byte for byte.

| # | Decision (Mark, 2026-12-15) |
|---|----------|
| 48 | The sample step reads "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." Nothing else on the board changed but its height. Measured (WebKit, Chrome in brackets): in the sample's column, 488.4 wide (489.7), the step ran one line and now runs two, 22.5 taller, in both panels and both engines; its letters end 29.7 inside the column's right edge (38.5); nothing runs past its column. The spaces decision 42 sets are unchanged (20 above the block, 12 to the Steps). Board height 2286 (2284); it was 2263 (2261). The file still has 1302 lines, with the board on line 1291. |

## Decision 49 (Phase 18; approved by Mark 2026-12-28)

Drawn 2026-12-27 on the board `P18_Draft`, part 6, for Phase 18 (a gap goes back to the library first). Approved by Mark 2026-12-28 on `look-p18-draft-version-gone`, as drawn. Rule in `canvas-generators/p18.py` (`LIB49`); measured by `p18-measure.mjs` (WebKit and Chrome, 1366, coarse; not device-verified). It has no board of its own and no file here: it is drawn in place on sketch 022's `../022-leaving-a-device/draft-version-gone.html` (parts 2, 3 and 6; snapshotted 2026-12-29 by `snapshot022.py`) and used on `browser-names.html` there. The four library files are unchanged and this file is the authority for 49. The board was drawn before the approval and still says "Proposed" and "Not approved": read those as history.

| # | Decision (approved by Mark, 2026-12-28) |
|---|----------|
| 49 | **An Entry row can hold more under its line.** The row holds a name, a line and its controls. This adds one place under them, as wide as the row, 12px below (`--gap-s`), inside the row's own dividers: `div.sc-entry__more`, last in `li.sc-entry`. A row with nothing more has no such element in the markup, and looks as built. What it holds is drawn for three uses: a paragraph, the built words list (`dl.sc-state__entries`) and an Outline button (a gone draft's words); plain lines (`ul.sc-entry__lines`, one Body each, no bullets, no space between: what a browser holds); and an In-place choice, which fills the row and stands at its top with no margin of its own (Remove from list). In `EntryRow.css`; existing tokens only: `.sc-entry__more { grid-column: 1 / -1; margin-top: var(--gap-s) }`, `.sc-entry__more .sc-choice { width: auto; margin-top: 0 }`, `.sc-entry__lines { margin: 0; padding: 0; list-style: none }`. When a control in the row opens it, that control is a Word with `aria-expanded`, its words change ("Show words", "Hide words"), and it keeps focus. Measured (WebKit, Chrome in brackets): a row closed 640 by 70, as built; open with four words 640 by 288.5; with three lines 640 by 149.5; "Show words" 90 by 18.2 (90.5 by 18.2), its tap area 90 by 44 (90.5 by 44). **Phase 18's: built before the screens that need it (sketch 022).** |

## Open

- **The fallback corner (for Phase 13 planning; not decided).** Sid proposed that the library's one focus rule also set the word corner at no weight, `:where(:focus-visible) { border-radius: var(--app-radius-word) }` in the App look, so a new component that forgets its corner still gets a rounded ring. It was never drawn or tested. As written it would round a middle Segmented option and an Axis mark stop, which breaks decision 20. Planning settles it: the two excepted controls opt out, or the fallback goes. The Round Ring Rule does not depend on it. `actions-and-places.html` names it as open in the rule's box. Settled for Phase 13 by 13-CONTEXT D-18 (Mark, 2026-11-29): the fallback is dropped; each library component sets its own ring corner, and a test fails on any App-look ring under 4px.
- The words on `page-pieces.html` are the surfaces brief's proposed words; the board fixes the pieces, not the wording. "This device" is a working name. Named by Mark 2026-12-13: the page is called "This device" (`decide-p16-device-page-name`; sketch 021).

## The ring sweep (measured, both engines)

`canvas-generators/controls-ring-sweep.mjs` lists every focus ring drawn on the four boards with the computed corner of the element it is drawn on (`controls-ring-sweep.json`). Run 2026-11-29 on the approved boards, Playwright WebKit and Chrome, 1366, coarse pointer. Both engines gave the same corner on every row.

| Board | Rings | Corners, WebKit and Chrome |
|-------|-------|----------------------------|
| LIB_Actions (App) | 16 | 10px on 6 (Filled, Outline twice, Place, Bar status item twice); 4px on 10 (the Word, links, the inline link, Back) |
| LIB_Forms (App) | 16 | 10px on 6 (text, figure, date, prose, menu twice); 4px on 6 (checkbox, radio, chip, two each); the 4 excepted: a first option `10px 0px 0px 10px` twice (Segmented, Axis mark), a middle option `0px` twice |
| LIB_Pieces (App) | 9 | 4px on 8 (focused headings, the focused Page title among them, and the entry row's link); 10px on 1 (the Fold row, in the library's markup) |
| LIB_Sheet (Sheet) | 3 | 0px on 3 (the built link, the library's Sheet-look link, the Sheet fold row) |

Run again 2026-11-29 on the boards at canvas version 607. 44 App-look rings in each engine; 4 are the excepted Segmented and Axis mark; of the other 40, none has a corner under 4px. The 3 Sheet rings are square. Against the first run (40 App rings): one more for the focused Page title, three more on the open Word question's focus panels.

Run again 2026-11-30 on the boards at canvas version 608, after the two answers were drawn; the table above is this run. 41 App-look rings in each engine (the three option panels of the Word question are gone); 4 are the excepted Segmented and Axis mark; of the other 37, none has a corner under 4px. The 3 Sheet rings are square. No ring that stayed changed its corner or its box, the Word's among them (43.6 by 18.2, 4px). Not device-verified.

## The review fixes, measured

`canvas-generators/controls-fix-measure.mjs` (`controls-fix-measure.json`), Playwright WebKit and Chrome, 1366, coarse pointer, on the boards as plain pages. Not device-verified.

- **Messages.** Every error message on `form-controls.html` was read back from the page: "Enter a version name." stands on the Text field and the Prose field; "Enter a version." stands nowhere. (At version 607 it also stood on two option panels, since removed.)
- **The Required hint.** A field with the hint is 85 tall and a filled field 64.2. So when the hint goes, what stands under the field moves up 20.8px. The boards draw it that way (a filled field has no line under it); Mark approved the record with no note on 2026-11-30, so it stays as drawn (decision 33).
- **The focused Page title.** "This device", 34/800: box 183.9 by 39.1 (183.7 in Chrome), 4px corner, 2px ink ring 2px off; the ring as drawn is 192.3 by 47.2 (192.7 by 48.2 in Chrome).
- **The Fold row's markup.** Heading text "BatchHidechurned 2 Aug 2026" in the build's markup and "Batch Hide churned 2 Aug 2026" in the library's; on the Sheet "BalanceHide" and "Balance Hide". The label, the control word and the slot stand in the same place in both markups (largest difference 0px, both engines); the row is 350 by 44. The heading's accessible name is "Batch, Hide, churned 2 Aug 2026" in both markups (Chrome's accessibility tree; in WebKit Playwright's own reckoning, not the engine's tree), taken from the button's label. So the fault was in the text, which is what a tool or a reader that skips the label gets. No screen reader was run.

## The two answers of 2026-11-30, measured

Same script, same engines, on the boards at canvas version 608 as plain pages, and on the boards as they stood at version 607 for the "before". Not device-verified.

**The leading mark (decision 31).** The mark is 20 by 20 at the field's left edge and the words start 26px in; the message is 13/600 in App ink and the mark's stroke is the same ink; the mark is hidden from screen readers. All 8 error messages drawn on `form-controls.html` carry it. WebKit and Chrome agree except where shown.

| Invalid cell | Field wide | Message | Lines, before | Lines, now | Message tall, now | Field tall, before | Field tall, now |
|--------------|-----------|---------|---------------|------------|-------------------|--------------------|-----------------|
| Field | 280 | Enter a recipe name. | 1 | 1 | 18.2 | 86.4 | 86.4 |
| Text | 280 | Enter a version name. | 1 | 1 | 18.2 | 86.4 | 86.4 |
| Number with unit | 190 | Enter a temperature, such as −6, or leave blank. | 2 | 3 (2 in Chrome) | 54.6 (36.4 in Chrome) | 104.6 | 122.8 (104.6 in Chrome) |
| Date | 190 | Enter the date you churned. | 1 | 2 | 36.4 | 86.4 | 104.6 |
| Prose | 280 | Enter a version name. | 1 | 1 | 18.2 | 136.4 | 136.4 |
| Menu | 180 | Required | 1 | 1 | 18.2 | 86.4 | 86.4 |
| Radio group | 144.8 (141.5 in Chrome) | Required | 1 | 1 | 18.2 | 130.4 | 130.4 |
| Segmented group | 230.1 (225.9 in Chrome) | Required | 1 | 1 | 18.2 | 94.2 | 94.2 |

A one-line message stays 18.2 tall and its field keeps its height. Two fields grew: the number field, as measured before the answer (three lines in WebKit), and the date field, which was not measured then: at 190 wide "Enter the date you churned." fitted on one line and now takes two in both engines, so that field is 18.2 taller. The Checkbox's Invalid cell draws its box only (2px ink border) and no message, so no mark stands there; its message is the Field's.

**The Word's hit area (decision 32).** The hit box is what the engine says a tap lands on, asked every quarter pixel; both engines answer per whole pixel.

| | Before (version 607) | Now (version 608) |
|---|---|---|
| The word's box, Clear | 43.6 by 18.2 (43.5 in Chrome) | the same |
| A tap lands on Clear over | 44 by 19 | 44 by 44 |
| Ring as drawn | 52 by 26.2 (51.4 by 26.2 in Chrome) | the same |
| Row of four words | 18.2 tall, letters 20 apart | the same; hit boxes 44 tall and as wide as each word (44, 60, 63, 112), about 11px apart |
| Caption line with Clear, Segmented | 24 tall, field 72; Clear 44 by 19 (44 by 18 in Chrome) | 24 tall, field 72; Clear 44 by 44 |
| Caption line with Clear, Axis mark | 24 tall, field 94 (93 in Chrome); Clear 44 by 19 (44 by 18 in Chrome) | 24 tall, field 94 (93 in Chrome); Clear 44 by 37: the stop under it takes 7 |
| Entry row | 70 tall; Clear 44 by 19; letters 20 from the link | 70 tall; Clear 44 by 44, all of it inside the row; letters 20 from the link |
| All 26 Words on the three boards | 18.2 tall boxes; hit 19 tall (18 or 19 in Chrome) | 18.2 tall boxes; hit 44 tall, or 37 where an Axis mark stop or a Segmented option lies under it (6 of the 26: five Axis marks and the Segmented with the longest words) |

The earlier ring figure for Chrome read 52.4 by 26.2; on the same focus cell it reads 51.4 by 26.2 in both the before and the after run, so the difference is the cell measured, not the change. Nothing that was drawn moved: box, ring, row and caption line are the same in both runs. The hit area reaches about 10px above and below a 24px caption line; what lies on top of it there (an Axis mark stop, a Segmented option) takes those taps, and what does not lie on top gives them up. The Standalone link was not part of the question and has no hit area: "Open batch" on an Entry row is 86.1 by 18.2 and takes taps over 87 by 19 (85 by 19 in Chrome).

## Decisions 34 and 35, measured

`canvas-generators/controls-fix-measure.mjs`, its `outline` and `links` parts (`controls-fix-measure.json`), Playwright WebKit and Chrome, 1366, coarse pointer, on the boards at canvas version 610 as plain pages; the "before" is the same script on the boards as they stood at version 608 (`controls-fix-measure-v608.json`). A hit is what the engine says a tap lands on, asked every quarter pixel through the middle as for the Word; both engines answer per whole pixel. Not device-verified.

**The Outline label, pressed and busy (decision 34).** Every Outline pressed and busy cell on the four boards: three on `actions-and-places.html` and the State block's Busy button on `page-pieces.html`. `form-controls.html` and `sheet-looks.html` draw none. WebKit and Chrome agree on every colour and ratio.

| Cell | Label, before | Label, now | On | Contrast, before | Contrast, now | Box |
|------|---------------|------------|----|------------------|---------------|-----|
| Outline, Pressed, "Send now" | #1475dd | #1163bc | #f3f4f2 | 4.12:1 | 5.38:1 | 107.9 by 44 (108.1 in Chrome), unchanged |
| Outline, Busy, "Send now" | #1475dd | #1163bc | #f3f4f2 | 4.12:1 | 5.38:1 | 107.9 by 44 (108.1 in Chrome), unchanged |
| Outline, Busy, "Sending" | #1475dd | #1163bc | #f3f4f2 | 4.12:1 | 5.38:1 | 97.3 by 44 (96.5 in Chrome), unchanged |
| State block, Busy, "Sending" | #1475dd | #1163bc | #f3f4f2 | 4.12:1 | 5.38:1 | 97.3 by 44 (96.5 in Chrome), unchanged |

The border stays the blue companion (#1475dd) at 2px. The label colour is the only change.

**The link hit area (decision 35).** The Word's rule, in the same CSS: `.sc-link:not(.sc-link--inline):not([data-look="sheet"]):not(.is-current)::after` draws the unseen box, 44 tall and at least 44 wide, centred on the link. It now stands behind all 26 App-look links on the boards: 12 on `actions-and-places.html` (8 Standalone, 4 Back) and 14 on `page-pieces.html` (13 Standalone, in the Entry rows and the State panels, and the Reading layout's Back link). The 7 Inline links, the 5 Sheet-look links and the one Current drawing have none. Each section now has a "Hit area" cell that draws the box dashed (a board note; the box is not drawn in the app).

| | Before (version 608) | Now (version 610) |
|---|---|---|
| Standalone, "Privacy and network policy": box | 189.3 by 18.2 (187.9 in Chrome) | the same |
| A tap lands on it over | 190 by 19 (188 by 19 in Chrome) | 190 by 44 (188 by 44 in Chrome) |
| Ring as drawn, focused | 197.8 by 26 (196.9 by 26.1 in Chrome) | the same |
| Back, "This device": box | 106.6 by 20 (105.4 in Chrome) | the same |
| A tap lands on it over | 107 by 20 (105 by 20 in Chrome) | 107 by 44 (106 by 44 in Chrome) |
| Ring as drawn, focused | 115 by 28.1 (114.4 by 28.1 in Chrome) | the same |
| Row of three links ("Open batch", "Open version", "Enter Sheet code") | 18.2 tall, letters 20 apart; hits 19 tall, 11 apart | the same row; hits 44 tall and as wide as each link (87, 97, 124; 86, 97, 124 in Chrome), 10 and 11 apart (11 and 11 in Chrome) |
| Entry row, "Open batch": box | 86.1 by 18.2 (85.5 in Chrome) | the same |
| A tap lands on it over | 87 by 19 (85 by 19 in Chrome) | 87 by 44 (86 by 44 in Chrome) |
| Entry row, Clear | 43.6 by 18.2 (43.5 in Chrome); tap 44 by 44 | the same |
| "Open batch" beside Clear | letters 20 apart, boxes 12 apart, hit areas 11 apart | letters 20 apart, boxes 12 apart, hit areas 10 apart (11 in Chrome): they do not meet |
| Entry row height | 70 (92.5 where the sentence wraps) | the same; both hit areas lie inside the row, 13.5 clear above and 12.5 below |
| Reading layout, Back over the Page title | 15 from the link's box to the title | the same; a tap lands on the link down to 11.6 below its box, 3.4 short of the title |

Nothing drawn moved. All 65 links and Words on the four boards stand where they stood, to the tenth of a pixel, in their cells in both engines; the rings and the Entry rows measure the same.

Where hit areas overlap. Every pair of a control with a hit area and any other control (button, link, field, menu, checkbox, radio, Segmented option, Axis mark stop) whose areas meet, on all four boards, sampled every pixel where they meet:
- No link's hit area meets another control. "Open batch" and Clear, the closest pair (letters 20 apart), keep 10px (11 in Chrome) between their hit areas.
- The only meetings are the Word's on `form-controls.html`, as measured for decision 32 and the same before and after: Clear on a caption line meets five Axis mark stops and the Segmented option "Chunky, separated", 39.8 by 6 each, and the stop or option on top takes the taps there (WebKit leaves Clear 7 of about 290 pixels over "Chunky, separated"); in WebKit only, Clear also meets a 4.9 by 6 corner of the option "Not evaluated" and takes 7 of the 42 pixels there.

The board's earlier hit figures for words wider than 180 were cut at 180 by the measuring script (it stopped 90px each side of the middle); it now walks 200 each side. No figure cited above or in "The two answers of 2026-11-30, measured" was that wide.

**Escape on the In-place choice (decision 36)** is behaviour, not a drawing. `page-pieces.html` carries it as a decision note in the In-place choice section, and the "Open, without warning line" note now reads "Cancel or Escape closes it and returns focus to Sign out." Nothing was measured; nothing on the panels changed.

## Decision 37 and the split, measured

`canvas-generators/controls-word-ink-measure.mjs` (`controls-word-ink-measure.json`): every Word and every App-look link on the four files, before (the files at `cf4bceb0`) and after, Playwright WebKit and Chrome, 1366, coarse pointer, as plain pages. A ground is the first painted background behind the control. WebKit and Chrome agree on every figure below. Not device-verified.

| State of the Word | Colour, before | Colour, now | On | Contrast, before | Contrast, now |
|---|---|---|---|---|---|
| Rest | #1475dd | #141414 | #ffffff | 4.55:1 | 18.42:1 |
| Hover (underline 1.5px) | #1475dd | #141414 | #ffffff | 4.55:1 | 18.42:1 |
| Pressed (underline 2px) | #1475dd | #141414 | #ffffff | 4.55:1 | 18.42:1 |
| Focus: the word | #1475dd | #141414 | #ffffff | 4.55:1 | 18.42:1 |
| Focus: the ink ring | #141414 | #141414 | #ffffff | 18.42:1 | 18.42:1 |
| Busy | not drawn: busy is a box's state, and no Word is drawn busy | | | | |

- **The pressed surface.** A Word's pressed look is its 2px underline; it takes no surface, so every pressed Word stands on white. Were a Word ever to stand on a grey, ink reads 16.70:1 on the subtle surface (#f3f4f2) and 13.04:1 on the pressed surface (#d6dad7), both over 4.5:1 (computed from the token values).
- **Where the Word stands.** 27 Words on the four files, every one #141414 with a #141414 underline, 14/600, on white: 10 in the Word section of `actions-and-places.html`, 2 in the Segmented and 5 in the Axis mark (Clear on a caption line) of `form-controls.html`, 10 in the Entry row of `page-pieces.html` (Clear). The State block and the In-place choice draw no Word: their actions are boxes. `sheet-looks.html` has none.
- **The Entry row.** Clear reads 18.42:1, "Open batch" 4.55:1, on the row's white.
- **Links stay blue.** Every App-look link (Standalone, Back, Inline) is #1475dd, 4.55:1 on white, as before.
- **Nothing moved.** All 64 Words and App-look links have the same box and stand in the same place in their cell, before and after, in both engines.

The boards' heights (`controls-board-measure.json`, WebKit; Chrome in brackets). The canvas frame of each library board equals its WebKit height, read back from `project/canvas.json` at version 620.

| Canvas board | Before, measured | Before, on the canvas | Now |
|---|---|---|---|
| `LIB_Actions` | 8322 | 8000, cut | 6095 (6041) |
| `LIB_Actions2` | new | | 2592 (2569) |
| `LIB_Forms` | 6819 | 6819 | 6841 (6647) |
| `LIB_Pieces` | 9764 | 8000, cut | 5725 (5689) |
| `LIB_Pieces2` | new | | 4433 (4432) |
| `LIB_Sheet` | 2454 | 2454 | 2476 (2476) |

The joined files are 8497 (`actions-and-places.html`) and 9945 (`page-pieces.html`) tall; every board grew by its subtitle's new line, and boards 1 and 3 by the decision 37 notes. The board titles are 68 to 109 characters. The tokens table alone would have left board 1 at 7814, 186px under the cap, and decisions keep landing on that board, so the Bar status item went with it.

The Phase 13 board check against the redrawn files and the build at `cf4bceb0`: coverage passes on all three boards (72, 38 and 7 cells), so the join kept every section and cell; it fails 164 lines, every one the Word's colour (`color`, the four `border-*-color` and `outline-color` on `button.sc-link--word`: board ink, app blue) in the Word section cells 3 to 9, the Entry row cells 0 and 1, and the live entries `word-clear` and `entries-live`. The build closes them.

## Not verified

- Nothing on the iPad or any device. The Word in ink was not seen on the iPad's screen; its colours are computed, not seen.
- The split boards were read back from `project/canvas.json`, not looked at inside the canvas page.
- The Word's hit boxes were asked of the engine (`elementFromPoint`), not tapped with a finger; whether a finger on the iPad finds the 44px is not known. The same holds for the links' hit areas (decision 35).
- The Outline label's new blue was measured as computed colour, not seen on the iPad's screen.
- Escape on the In-place choice is not drawn and was not tried; it is for the build.
- The error mark was not seen on the iPad, and no screen reader was run on a marked message.
- No screen reader was run on either Fold row markup; WebKit's own accessibility tree was not read.
- The boards inside the canvas page itself (they were opened as plain pages).
- In Chrome the date field's calendar button is cut off at 120 wide; the iPad's own date control was not seen.
- The Bar status item is first in the bar's tools, so first in Tab order ahead of Search; that needs a Tab-walk on the iPad when it is built.
- Decisions 46 and 47: nothing on the iPad, in Split View or on any device; nothing is built; no screen reader run on the fifth panel; the narrow State block was measured with the build's narrow rules forced into a plain page, not in a real narrow window.
- Decision 49: nothing on the iPad or any device; no screen reader run; nothing is built; not drawn under 724.
