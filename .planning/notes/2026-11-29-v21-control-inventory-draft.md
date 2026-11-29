# Control library inventory, v2.1 (for confirmation)

**Status:** listed by Sid 2026-11-29 for COMP-02. Confirmed by Mark on 2026-11-29. Drawn the same day on the canvas page "v2.1 control library" (boards LIB_Actions, LIB_Forms, LIB_Pieces, LIB_Sheet); Mark answered the board decisions and approved the boards the same day, recorded below. Snapshot: `.planning/sketches/018-control-library/`. No code. Nothing here was measured in this run; what exists today is taken from Bishop's sweep of 2026-11-28 (`.planning/notes/2026-11-28-field-chrome-sweep/`, WebKit and Chrome at 1366, not device-verified) and from reading `app/src/ui/`.

**Rules this list follows (Mark, 2026-11-29)**

- Each control is a shared component that owns its look. Its only switch is Sheet or App (COMP-01).
- The App look is complete: every control has one. The Sheet look is drawn only where a Sheet uses that control (COMP-02).
- v2.1 builds the library and uses it on new pages only. No existing destination is swapped (COMP-04).
- Names are working names for the components, not screen words.

**States, in one place.** Every interactive control has rest, hover, focus and pressed unless its row says otherwise. Focus is the ink ring in both looks (decided 2026-10-06). **Disabled is deliberately absent from the whole library:** the App has no approved disabled state, and a control that cannot act now says so in words when pressed, or shows busy. Today's stylesheet does carry a dashed-border `button:disabled`; whether the library keeps any disabled state is decision 6. Hover and pressed in the App are not yet approved values (DESIGN.md calls them unresolved); the one design pass settles them.

## The controls (24)

| # | Name | For | Variants | States that apply | App look | Sheet look | v2.1 page uses it | Exists today |
|---|---|---|---|---|---|---|---|---|
| 1 | Button | Doing something on this page | Filled (the one main action), Outline (any other action), Word (a quiet action set as an underlined word, such as Clear or Correct; drawn the same as a Standalone link, designed and not built in v2.1, decision 10) | Rest, hover, focus, pressed, busy (the label says what is happening). No picked. Disabled absent | Yes | To confirm by measuring: only if a button stands on the read Sheet or in print. The paper column's Cancel, Save batch, Done and Done differently are App (decision 4) | Yes | `Button.jsx` carries the Tab rule only, 83 call sites. Look comes from `.notebook-action`, `.home__action`, `.text-control`, `.notebook-link` (six buttons) or from where the button sits. Record batch in the log has a grey border where every other filled action has a blue one |
| 2 | Link | Going somewhere | Inline (inside a sentence), Standalone (a word or phrase on its own line or in a row), Back | Rest, hover, focus, pressed, current. Visited is deliberately the same as rest | Yes | Yes: links on a Sheet-ground page, in ink with the hairline underline | Yes | `Link` and `NavLink` with a literal `tabIndex={0}`; look from `.notebook-link`, Home's list rules and placement |
| 3 | Place | A destination in the bar, the rail, the fly-out and the tab row | Link, Button (Import, Export, Close), tab tile | Rest, hover, focus, pressed, current (subtle surface and weight 600) | Yes | No: a Sheet has no navigation | No: the shell is not swapped (COMP-04). Listed because the Bar status item takes its shape | `.shell__place` in `Shell.jsx` |
| 4 | Text field | One line of typed entry | Text, Number with unit, Date | Rest, hover, focus, filled, invalid, required (the quiet "Required" hint). No disabled. Read-only not needed | Yes | No: grams, as-made grams and the step target stand on the paper column, which is App (decision 4) | No | No shared component. 39 raw textareas in 14 files with 10 class sets, 4 raw inputs, `oneLineField.js`. Two App variants measured: white with 10px padding in a field wrapper; unfilled with 6px in the log |
| 5 | Prose field | Several lines of the maker's words | One; grows with its content | Rest, hover, focus, filled, invalid, required | Yes | No: Sheet description and step text stand on the paper column, which is App (decision 4) | No | `textarea.prose-field`. Unboxed in the record pen, boxed on Recipe description: one class, two looks |
| 6 | Menu | Picking one from a long or changing list | One | Rest, hover, focus, open (the browser's own list), picked value shown, invalid | Yes | No: no Sheet draws a menu of its own. The From batch menu is App context and took the Sheet look by accident. Settled by decision 4 | No | `Select.jsx` (Tab rule and the iPad focus stop), 4 call sites; look from `.ink-field` and placement |
| 7 | Checkbox | One yes or no | Box with label | Rest, hover, focus, pressed, checked, invalid | Yes | No: Skipped and uses stand on the paper column, which is App (decision 4). One box shared with the Chip toggle (decision 5) | No | `Checkbox.jsx`, 4 call sites. The one App checkbox (From batch) has the Sheet look: square, ink, navy tick |
| 8 | Radio | Picking one from a short list set out as a list | Dot with label | Rest, hover, focus, pressed, picked, invalid (on the group) | Yes | No: a Sheet picks only through the scale and the checkbox | No | `Radio.jsx`, 3 call sites, all inside Segmented and Axis mark. No stand-alone radio look exists |
| 9 | Segmented | Picking one of two to four short words, final once picked | With Clear, without Clear | Rest, hover, focus, pressed, picked, invalid (on the group, with its message) | Yes | No: its users (the record pen, creation Setup) are App context since 2026-09-23. The Sheet tokens for it in DESIGN.md stay as they are | No | `Segmented.jsx`, 4 call sites. 10px outer corners, 0 inner, grey border, blue when picked |
| 10 | Axis mark | A scale's stops (the tasting battery) | Core scale, recipe's own scale | Rest, hover, focus, pressed, picked, cleared | Yes | No: on paper a scale is printed blank for the pen and is not a control | No | `AxisMark.jsx`; shares the segmented option's box |
| 11 | Chip toggle | Marking one of several that may all apply (problems) | One | Rest, hover, focus, pressed, on | Yes | No: used only in the record pen | No | `button.chip-toggle`; its box is 13px with 4px corners and a grey border, unlike the checkbox |
| 12 | Field | The frame every form control sits in: caption, the control, helper, the one feedback line | With helper, without | Rest, required, invalid (the message replaces the hint in the same place) | Yes | No: no field stands on a Sheet (decision 4) | No | `FieldFeedback.jsx`, `label.notebook-field`, `.pen-caption`, `.pen-helper`. The bug where the From batch menu crowds its caption belongs here |
| 13 | Fold row | Showing or hiding a section | With a count or date slot, without | Rest, hover, focus, pressed, open, closed | Yes | Yes: the Sheet's own section folds (to confirm by measuring which folds stand on paper) | No | `FoldRow.jsx`; heading and button read out as one word ("BalanceHide"), a parked bug |
| 14 | Heading | Naming a page, a section or a block | Page title, Section heading, Block heading | Rest; focused when the app moves focus to it. Not interactive: no hover or pressed | Yes | Yes, and already drawn: the Sheet's region name. Nothing new to design | Yes | App title, lead-name, name and identity roles; `.place__title`; Sheet region name |
| 15 | Bar status item | Saying in the bar what is true of this device's copy, and leading to its page | One; one phrase or two | Rest, hover, focus, pressed, current, attention (ink outline). Its five meanings are data, not states of the control | Yes | No: App chrome only, never printed | Yes | Nothing. Takes the Place's shape |
| 16 | Status mark | The shape that goes with a state's words | Tick, open circle, arrow up, circle with slash, exclamation mark | None: a still drawing in ink, hidden from screen readers | Yes | No | Yes | Nothing. The shell's icons set the grammar (20px, 1.5 stroke) |
| 17 | State block | The one place a page says what is true now and offers the one action | With button, without | Rest. Its Heading takes focus after an action. Its Button carries its own states | Yes | No | Yes | Nothing |
| 18 | In-place choice | A question answered where it was asked, with no dialog | With warning line, without | Closed (left out of the markup), open | Yes | No: the Sheet's save ceremonies are not swapped in v2.1 | Yes | Kin only: the save ceremony, Rename's two fields |
| 19 | Entry row | One thing in a list, with what it is, what happened and what can be done | With action, without | Rest; removed (focus moves on) | Yes | No | Yes | Kin only: Home's row, History's row, `VersionRow`, `BatchRow` |
| 20 | State panel | Standing in for a page that cannot be shown yet | Working (with a count in words), Done, Stopped, Signed out | Rest | Yes | No: the "no recipe found" page keeps its Sheet ground and is not swapped | Yes | Kin only: `Placeholder.jsx`, `DeskOnly.jsx`, the not-found page |
| 21 | Result line | Saying beside a control what its last press did | Plain, Advice (a short titled paragraph) | Empty (left out), shown | Yes | No | Yes | Kin only: `.field-error`, the log's provenance line |
| 22 | Page notice | A short word about the page the maker is on | Timed (five seconds), Staying | Empty, shown | Yes | No: hidden in print, App card even over paper | Yes | `PageNotice.jsx` and `usePageNotice`; built and approved 2026-10-25 |
| 23 | Announcer | Saying a change to a screen reader | Polite. Assertive deliberately absent, pending decision 9 | Silent, speaking | Yes (it has no look) | No look in either | Yes | `useAnnouncer.js`, `useStructureWord`, the notice's `role="status"` |
| 24 | Reading layout | A page that is read, not worked | One | Rest | Yes | No | Yes | Nothing |

**Counts.** 24 controls. All 24 have an App look. At most 4 need a Sheet look (Link, Fold row, Heading, Button; Heading's is already drawn), since the paper column is App (decision 4). Button's Sheet look, and a Sheet look for its Word variant, are confirmed by measuring the read Sheet and print before the boards. 13 are used by a v2.1 page (Button, Link, Heading, Bar status item, Status mark, State block, In-place choice, Entry row, State panel, Result line, Page notice, Announcer, Reading layout). The 11 others are designed in the same pass and built in the library phase, and wait for a later milestone to be used.

**Not in the library:** the Import error panel, the fly-out and its scrim, the tab row's More panel (shell pieces, not swapped); the graduated rule, the target chip and the ingredient table (Sheet signatures, not controls).

## Decisions that are Mark's

1. **One App field or two.** The sweep measured two: white fill with 10px padding inside a field wrapper, and no fill with 6px in the log. Recommended: one, the white field with 10px. The library cannot own a look that still depends on where the field sits.
2. **Segmented corners and border.** Today 10px outside, square inside, grey border. Options: (a) keep the joined shape and settle the border colour; (b) separate options, each with the full 10px corner. Axis mark follows whichever is chosen.
3. **The prose field's box.** Unboxed in the record pen, boxed on Recipe description. Options: (a) always boxed in the App; (b) always unboxed in the App, with a bottom rule when empty; (c) keep both as two named variants. Recommended: (a).
4. **The editors' paper column.** It is Sheet ground inside App pages, with Sheet-look fields and the picker's App-look Name and Category on it. Is a control on that column Sheet or App? This decides whether Menu needs a Sheet look.
5. **The App checkbox and the chip's box.** The one App checkbox has the Sheet look; the chip's box is 13px with 4px corners. The planner's suggestion, not decided: the checkbox takes the grey border and blue tick of the chip. Also whether Record batch takes a blue border like every other filled action.
6. **Disabled.** Recommended: none in the library, in either look; busy and words do the work. The existing dashed-border disabled button would go when its page is swapped.
7. **Hover and pressed in the App.** Not approved values today. The design pass proposes them; Mark approves them on the board.
8. **Whether Place joins the library now.** It is listed and not rebuilt. The Bar status item is new and must match it, so the two would be drawn together.
9. **Polite only, or an assertive announcement too** (carried from the surfaces brief).
10. **Button's Word variant against Link.** Proposed rule: it is a Button when it does something here and a Link when it goes somewhere, whatever it looks like.

## Answered by Mark, 2026-11-29

- Decision 1: one App field look, the white one.
- Decision 2: segmented options are joined.
- Decision 3: the prose field is always boxed in the App.
- Decision 6: no disabled state in the library.
- Decision 9: announcements are polite only.
- Decision 4: the editors' paper column is all App look. The Sheet look is drawn only for the read Sheet and print.
- Decision 5: the App checkbox and the chip's box are one drawing: grey border, 4px corner, app-blue tick, one size settled on the board. The library's Filled button has one look, with the blue border; Record batch keeps its grey border until its page is swapped (COMP-04).
- Decision 8: Place is listed and drawn on the Bar status item's board, from the shell as built. It is not built in v2.1.
- Decision 10 (Sid's recommendation, accepted): the Word variant stays, drawn the same as a Standalone link with no mark, designed and not built in v2.1. A Button does something here and a Link goes somewhere, whatever it looks like. A word never does something that cannot be taken back; that takes a box. On the v2.1 pages Clear on an Entry row is an Outline button, judged on the board at five entries; if it reads too heavy the Word is built in v2.1 after all. The App's three drawings of the word (ink 400 as `.text-control`, blue 600 in the batch log, blue 600 as `.notebook-link`) become one, proposed on the board.
- Roadmap decision 17: Phase 13 builds only the controls v2.1 uses; the rest are designed and stay unbuilt.
- Boards at 1366 only; 393 boards are not needed yet.

## Answered by Mark on the boards, 2026-11-29 (Mark's List rows `decide-v21-lib-...`)

- Hover and pressed in the App (decision 7; `-hover-pressed`): weight where there is a line (border 1 to 2px, underline 1 to 1.5px), surface where there is none (Filled goes to a darker blue; Place and the status item take the subtle surface). Pressed shows on every pointer. Busy is the pressed look with the label changed. One new colour, `--app-blue-pressed` `#1163bc`.
- The Word's one drawing (`-word-drawing`): blue companion, 14/600, underline 1px, 2px off, 44px hit area. The Standalone link is drawn the same.
- The built bar tools (`-bar-tools-hover`): Search, Import and Export take the same hover and pressed when the status item lands in Phase 17. A named exception to COMP-04.
- Typed words in an App field (`-field-text-colour`): App ink.
- The box's one size (`-box-size`): 16px for the checkbox, the chip's box and the radio dot.
- Clear on an Entry row (`-entry-row-clear`): the Word. This changes decision 10 above in one respect: the Word is built in v2.1. Clear is read as putting a notice away, not as a discard; if Clear ever deletes a record it must become a box.
- The focus ring on a word or a link (`-focus-ring-on-words`, `-word-ring-room`): rounded, with room. A 4px corner (`--app-radius-word`) and 4px room each side inside the ring (`--app-pad-word`), so the ring stands 6px off the letters; words and links in a row stand 20px apart (`--gap-m`). A link on Sheet ground and the built fold rows stay square.
- **Rule (Mark, 2026-11-29, in chat: "the design should force round corners on focus rings in the App look"):** in the App look every focus ring has rounded corners, on every control, the Fold row included. The library forces it; it is not a per-control choice. One exception (Mark, 2026-11-29): a Segmented option and an Axis mark stop keep the ring of their own joined shape, rounded on the outer corners of the end options and square where options meet. The Sheet look is outside the rule: its focus ring stays square (Mark, 2026-11-29: "I'm ok with the Sheet having different focus rings since it is more square anyway").
- The ring on a link inside a sentence (`-inline-link-ring`): on the link, 0px off (`--focus-outline-offset-inline: 0px`), inline links only.
- Measured for the boards (WebKit at 1366): no button and no underlined word stands on the read Sheet, and print has no controls, so Button and the Word have no Sheet look. The Sheet look is Link, Fold row and Heading only.

## Approved by Mark, 2026-11-29 (Mark's List)

- The boards (`look-v21-control-library-settled`): "approve", Done. The row asked him to approve or change the Invalid look on it, so the approval covers the Invalid look of fields and groups as drawn: the control's border goes to 2px ink, the message stands in the hint's place in ink (13/600), a checkbox's box takes the 2px ink border, a group says it in its message only, and nothing is red.
- Hover, pressed and Current off the App answer (`decide-v21-lib-sheet-link-and-fold-states`): "As drawn on the boards". The Sheet-look link takes hover (underline 1.5px), pressed (underline 2px) and Current (bold ink, no underline, not a link). Both fold rows, App and Sheet, take hover (the control word's underline 1.5px) and pressed (2px). The built fold rows on existing pages do not change in v2.1 (COMP-04).

Nothing on the boards is marked proposed any longer.

## Still open, for Phase 13 planning

- **The fallback corner.** Sid proposed that the library's one focus rule also set the word corner at no weight (`:where(:focus-visible) { border-radius: var(--app-radius-word) }` in the App look), so a new component that forgets its corner still gets a rounded ring. It was never drawn or tested, and Mark has not decided it. As written it would round a middle Segmented option and an Axis mark stop, which breaks his exception. Phase 13 planning settles it: the two excepted controls opt out, or the fallback goes. The Round Ring Rule itself does not depend on it: every App component carries its own corner.

## Corrections from Sid, 2026-11-29 (read from source, not measured)

- Rename wears `.notebook-link`, not `.text-control`. Six buttons wear `.notebook-link` (Edit, Resume editing, Show changes, Rename, Clear filters twice); the Button row's "Exists today" cell had left that class out.
- `design-full.md` line 568 names Add tasting as both a box and a word. The code has a word (`PenFoot.jsx`).
- The same line says a box discards, but Cancel is a word in `Method.jsx`, `IngredientPicker.jsx` and `IngredientTable.jsx`.
- `design-full.md` line 569 says the word is 44px tall wherever the pointer is coarse. From 724 up it is the height of its word with a 44px hit area behind it.
- Counts: 51 underlined-word buttons today (45 `.text-control` call sites in 13 files plus the 6 `.notebook-link` buttons); 31 repeat per row, step or item.
- Not checked: whether the creation editor's Remove words can be undone. If they cannot, they break the rule in decision 10 and need a look when the editors are swapped.
