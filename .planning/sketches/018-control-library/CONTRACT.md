# Sketch 018: structural contract

**APPROVED 2026-11-29** by Mark (`look-v21-control-library-settled`, `decide-v21-lib-sheet-link-and-fold-states`, and the `decide-v21-lib-...` rows of the same day). `README.md` holds the decision log. Revised the same day for the five fixes from the critique review (README decisions 26 to 30; canvas version 607), and on 2026-11-30 for Mark's two answers of that day (README decisions 31 and 32: `decide-v21-lib-error-leading-mark`, `decide-v21-lib-word-hit-area`; canvas version 608).

Read with the files themselves. Their markup and inlined CSS are the authority; this note names what they hold so a planner, a checker and UAT cite one source.

Figures are Playwright WebKit with a coarse pointer at 1366, checked in Chrome. Not device-verified.

## 1. What is a target and what is not

- Targets: every panel drawn with the library's own classes (`.sc-...`), in each state shown.
- Not targets: panels tagged "as built" under "The App's three drawings today", "As built · square" style comparisons, and "For comparison only". They show the difference. No panel is tagged "proposed · open" any longer; an error message drawn without the mark is not a target.
- Drawn from the build and not changed in v2.1: the Place, the Page notice, the Sheet's Heading. The Fold row panels are drawn from the build's markup under the built stylesheet, with the library's hover, pressed and App focus ring drawn over it (the next line says what the library's markup changes); the built fold rows on existing pages do not change in v2.1 (COMP-04).
- The Fold row's markup: the panels tagged "as built" hold the build's heading-with-button markup, and that markup is not the target. The library's Fold row must not read out its heading and its button as one string ("BatchHide"): the label, the control word and the slot are kept apart in the heading's text. Drawn in the fold panels not tagged "as built", with a space between the parts; it looks the same (measured in both engines: largest difference 0px). The heading's accessible name is "Batch, Hide, churned 2 Aug 2026" in both markups (Chrome's accessibility tree; no screen reader run).
- Built in Phase 13: only the controls a v2.1 page uses (roadmap decision 17): Button (Filled, Outline, Word), Link, Heading, Bar status item, Status mark, State block, In-place choice, Entry row, State panel, Result line, Page notice, Announcer, Reading layout. The form controls on `form-controls.html`, the Fold row and the Place are designed and not built.

## 2. The looks

- Two looks, App and Sheet. The App look is complete. The Sheet look exists for Link, Fold row and Heading only (`sheet-looks.html`). The editors' paper column is all App look.
- No disabled state in either look.
- Button: Filled, Outline, Word. 44px floor, 10px radius, 12 by 20 padding, 14/600. The Word and the Standalone link are one drawing in two colours: the Word in App ink (`--app-text`), the link in the blue companion; 14/600, underline 1px, 2px off (decision 37, Mark 2026-11-30). The Word's 44px target is a hit area behind the word (Mark, 2026-11-30): an unseen box, 44 tall and at least 44 wide, centred on the word, that takes the tap and draws nothing (`.sc-link--word::after` on the boards). The word's box (43.6 by 18.2 for Clear), its ring (52 by 26.2), its row (18.2 tall, letters 20px apart) and a caption line it stands on (24 tall) do not change. A tap lands on Clear over 44 by 44; where a control lies on top of the hit area (an Axis mark stop under a caption line) it takes those taps: 7px there, leaving 44 by 37. Every App-look link except Inline takes the same hit area: the Standalone link, the Back link and the Entry row's link (decision 35). Inline links, Sheet-look links and Current have none.
- Box: 16px for the checkbox, the chip's box and the radio dot; grey border, 4px corner, blue companion tick or dot.

## 3. States

- Hover (fine pointer): a border goes 1 to 2px with the padding giving up the same, so no box changes size; an underline goes 1 to 1.5px; Filled takes `--app-blue-hover`; a Place and the Bar status item take the subtle surface.
- Pressed (every pointer): Filled takes `--app-blue-pressed`; Outline and the form boxes take the subtle surface with the 2px border; a Place and the Bar status item take `--app-surface-pressed`; a word's underline goes to 2px.
- Busy: the pressed look held, the label changed. No spinner.
- Required: the "Required" hint shows only while the field is empty. It goes once the field is filled, and a filled field has no line under it.
- Caption: no field stands without a visible caption. A step field is a Field like any other.
- Invalid: the control's border is 2px App ink; the message takes the hint's place, 13/600 in App ink, led by the library's exclamation Status mark (Mark, 2026-11-30): 20 by 20, at the field's left edge, 6px before the words, in App ink, hidden from screen readers; a second line starts under the words. A checkbox's box takes the 2px ink border; a group (Radio, Segmented) says it in its message only, and that message carries the mark too. No red. A one-line message is 18.2 tall with the mark, as without. The words have 26px less to stand in: at 190 wide the number field's message takes three lines in WebKit (two in Chrome) and the date field's two.
- Sheet-look link: hover underline 1.5px, pressed 2px, Current bold ink with no underline.
- Fold row, both looks: the control word's underline goes to 1.5px on hover and 2px pressed.

## 4. Focus

- The ring is 2px ink, 2px off, in both looks. On a link inside a sentence it is 0px off.
- App look: every ring is rounded. A box, a field, a place or a full row carries the 10px control corner; a word, a link, a focused heading and the box-and-word row of a checkbox, radio or chip carry the 4px word corner, with 4px room each side taken back by an equal negative margin. The Fold row's ring takes the 10px corner with 12px room each side.
- On arrival at a new page the Page title takes focus. A heading takes focus only when the app puts it there (on arrival, or after an action) and is never a Tab stop. This binds pages new in v2.1; built pages are tracked by `bug-keyboard-focus-and-structure-holes-v2`.
- Exception: a Segmented option and an Axis mark stop keep the ring of their joined shape (end options 10px outside and square inside; a middle option square).
- Sheet look: the ring is square.
- Measured: 41 App rings, the focused Page title among them, 4 of them the exception, none of the other 37 under 4px; 3 Sheet rings at 0px; WebKit and Chrome alike (README, "The ring sweep"; run 2026-11-30 at canvas version 608).
- Open, not part of this contract: the `:where(:focus-visible)` fallback corner (README, "Open"). Settled for Phase 13 by 13-CONTEXT D-18: dropped; each component sets its own corner and a ring test holds the 4px floor.

## 5. Tokens to add in Phase 13

None of these is in `tokens.css` today. Everything else on the boards reads an existing token.

| Token | Value | Kind |
|-------|-------|------|
| `--app-blue-hover` | `#136ed0` | new name, existing value |
| `--app-blue-pressed` | `#1163bc` | new colour |
| `--app-surface-pressed` | `var(--app-divider)` | new name, existing value |
| `--app-control-edge` | `var(--app-text-secondary)` | new name, existing value |
| `--app-size-box` | `16px` | new name, existing value |
| `--app-radius-box` | `var(--app-radius-rail)` | new name, existing value |
| `--app-field-w-figure` | `64px` | new size |
| `--app-radius-word` | `var(--app-radius-rail)` | new name, existing value |
| `--app-pad-word` | `4px` | new name, existing value |
| `--focus-outline-offset-inline` | `0px` | new value |
| `--app-col-page` | `640px` | new name, existing value |

The board's table (`actions-and-places.html`, last section) says what each is for.

## 6. The Reading layout amendment (README decisions 38 to 40; approved by Mark 2026-11-30, in chat)

Drawn on `page-pieces.html`, section "Reading layout · amendment". Targets: the panels tagged "approved 2026-11-30"; the "before the amendment" panels are not. No new token. Built in Phase 14's first plan, before the policy page (sketch 019).

- 38 · In a Reading layout, a Body paragraph after a Body paragraph, and a Steps list before or after one, stand 12px apart (`--gap-s`). Section headings keep 32 above and 6 under.
- 39 · Steps, a new piece: `ol.sc-steps` with `role="list"`, each `li.sc-step` a grid of an aria-hidden number (`span.sc-step__n`: Body size, 600, tabular figures, App ink) and a Body paragraph, 12px (`--gap-s`) between them, the number on the words' first baseline; an optional lead in 600 (`span.sc-step__lead`). Steps 12px apart. The list sets Body's font size, so its 65ch measure is a paragraph's. Rest only; a link inside a step is the Inline link.
- 40 · The Page title keeps 6px (`--gap-xs`) under it in a Reading layout, at rest and focused, so its focus ring stands 2px clear of the date line's box.
- Measured (WebKit, Chrome alike unless noted): paragraphs 0 to 12px apart; number to words 12px, 0px between baselines; ring 2px into the date box before, 2px clear after (5.7px above the date's letters, 4.8 in Chrome). Not device-verified; no screen reader run on the list.

## 7. The round 3 amendment (README decisions 41 to 43; approved by Mark 2026-12-05, `look-p15-round3-offline-shell`)

Drawn on `round-3-amendment.html` (canvas board `R3_Library`). Targets: the panels tagged "proposed", which are approved; "Before the amendment" is not. No new token. Built in Phase 15 before the screens that need it (sketch 020).

- 41 · Bar button: `button.sc-ring.sc-barbtn`, `type="button"`, with an aria-hidden `svg.sc-barbtn__icon` (20px, 24 viewBox, 1.5 stroke, no fill) and the caller's words, 14/400 App ink; 12 by 20 padding, 10 radius, 44 tall, no border, no fill. States: rest, hover (fine pointer, subtle surface), pressed (`--app-surface-pressed`), focus (ink ring 2px, 2px off, 10px corner), busy (pressed held, label changed, `aria-busy`, the click dropped). No disabled, no current. First in the bar's tools, left of Search; the Bar status item stands left of it in Phase 17. Search, Import and Export take the library's hover and pressed in Phase 15 (decision 15 brought forward).
- 42 · In a Reading layout a titled block (the Result line's Advice: Block heading over Body) stands 20px (`--gap-m`) below a paragraph, a Steps list or another titled block; what follows it stands 12px (`--gap-s`).
- 43 · When a link names a section of a Reading layout page, that section's heading takes focus on arrival in place of the Page title, and the page scrolls so it stands under the bar. The heading is never a Tab stop. Ring as on a focused Page title: ink, 4px word corner.
- Measured (WebKit, Chrome alike unless noted): paragraph to block 20px, block to block 20px, block to Steps 12px, Block heading to its words 2px; Update 113.3 by 44 (112.2 by 44 in Chrome), 20px from Search. Not device-verified; the bar's Tab order with Update in it not walked.

## 8. The round 4 amendment (README decision 44; approved by Mark 2026-12-13, `look-p16-round4-part-a`)

Drawn on `round-4-amendment.html` (canvas board `R4_Library`). Target: the panel "Proposed"; "As built, with an empty date line" is not. No new token. Built before the page that needs it, This device (sketch 021).

- 44 · A Reading layout given no date leaves its date line out of the markup, and what follows the Page title stands 20px (`--gap-m`) below it. Nothing else in the layout changes. In `ReadingLayout.css`.
- Measured (WebKit, Chrome alike): the Page title to the State block 20px; as built, with an empty date line, 32px. Not device-verified.

## 9. The second round 4 amendment (README decision 45; approved by Mark 2026-12-13, `look-p17-tools-list-option-c`)

Drawn on `round-4-bar-list.html` (canvas board `R4_ToolsList`). Target: every panel; the board's words "proposed" and "Not approved" are history. No new token. Built and shown on `/components` before the bar that uses it (sketch 021, `tools-from-724-to-1099.html`; 16-CONTEXT D-09). The board's section "As BarList.css and BarList.jsx would carry it" holds the CSS and the open markup; take both from there.

- 45 · Bar list: `div.sc-barlist` holding the Bar button (decision 41: `button.sc-ring.sc-barbtn`, `tabindex="0"`, `aria-expanded`, a three-line `svg.sc-barbtn__icon`, the caller's words, "Tools") and, only while open, `ul.sc-barlist__list` with `role="list"` and an id the button names in `aria-controls`. Closed: no list in the markup, no `aria-controls`. Rows, each in an `li`: Search an `a.sc-ring.sc-baritem` with `href="/search"` and `tabindex="0"`; Import and Export a `button.sc-ring.sc-baritem`, `type="button"`, `tabindex="0"`; each an icon then its word.
- The button's states: rest, hover (fine pointer only, `--app-surface-subtle`), pressed (`--app-surface-pressed`), focus (ink ring 2px, 2px off, 10px corner), open (`aria-expanded="true"`: the pressed surface held, words kept). No busy, no disabled, no current.
- The list: `inset-block-start: calc(100% + 2 * var(--gap-xs) + var(--app-rule-row))`, `inset-inline-end: 0`, `width: max-content`, `min-width: 100%`, padding `--gap-xs`, `--app-background`, a `--app-rule-row` line in `--app-divider`, `--app-radius-control`, `z-index: var(--app-z-import-errors)`. No shadow, no scrim.
- A row: `min-height: var(--touch-min)`, padding `--gap-s` by `--gap-m`, gap `--gap-xs`, no border, `--app-radius-control`, `--app-text`, `--face-grotesk` at `--app-size-meta`, 400, icon `--app-size-icon`. States: rest, hover (fine pointer only, `--app-surface-subtle`), pressed (`--app-surface-pressed`), focus (the ink ring), current (`aria-current="page"` on Search on the Search page: `--app-surface-subtle`, words still 400).
- Keys: Enter, Space or a tap on Tools opens, focus stays on Tools. Tab: Search, Import, Export, then on to the page and the list closes. Shift+Tab from Search: Tools, list still open; from Tools: Update, list closes. Escape with focus on Tools or in the list: closed, focus on Tools. A tap outside: closed; focus where the tap puts it, or on Tools if it was in the list and the tap lands on nothing that takes focus. Tools pressed again: closed, focus on Tools. No arrow keys. No native menu (`select`) and no input in the list, so the iPad's hardware Tab never leaves the page from it; no focus is moved by script on opening.
- Choosing a row: Search goes to Search, the list closes, focus is the Search page's own arrival focus. Import: the list closes before the file picker opens; focus on Tools once the picker is closed; a refused file opens the Import error panel where the list stood, and its Close puts focus back on Tools. Export: hands the file, the list closes, focus on Tools. The hidden file input keeps `tabindex="-1"` and stays outside the list.
- Heard (the board's words for these roles, not a recording): "Tools, button, collapsed"; "Tools, button, expanded"; "list, 3 items", then "Search, link" (on the Search page "Search, current page, link"); "Import, button"; "Export, button". The icons are aria-hidden. No live region.
- The caller passes the words, the icon name and the rows (each an icon name and words, and either where it goes or what it does); never a class or a style. Four icon names join the library: tools (three lines), search, import, export (the shell's own drawings).
- Measured (WebKit, Chrome in brackets): Tools 100.2 by 44 (98.7 by 44); a row 111 by 44 (109.8 by 44); the list 125 by 146 (123.8 by 146), 6px below the bar's foot, 0px between its right edge and Tools'; a focused row's ring 2px inside the list's edge; every box the same size at rest, hover, pressed, focus, open and current. Not device-verified: nothing on the iPad, no screen reader run, nothing built; the Tab path was walked in Playwright WebKit and Chrome on the board, not with the Magic Keyboard; Escape and an outside tap are drawn, not run.

## 10. The third round 4 amendment (README decision 46; approved by Mark 2026-12-15, `look-unknown-address-page`, Done with no note)

Drawn on `round-4-no-page-panel.html` (canvas board `R4_PanelNoPage`). Target: every panel; the board's words "proposed" and "Not approved" are history. No new CSS, token or prop. Built before the page that needs it (sketch 021, `address-not-found.html`), in Phase 16 by a quick task.

- 46 · State panel, fifth variant, "No page": `div.sc-panel` holding `h1.sc-h1` (`tabindex="-1"`, focus on arrival), `p.sc-body`, and `div.sc-acts` with one Standalone link (`a.sc-ring.sc-link`, `data-look="app"`, `tabindex="0"`). No `.sc-count`, no button. It stands under the bar as built, not under the panel's bar.
- The link's looks are the Standalone link's: underline 2px pressed; focus the ink ring with the 4px word corner and the 44px hit area behind the word (decision 35).
- `/components` shows the fifth variant with the other four.
- Measured (WebKit, Chrome in brackets): at 600 wide the title 34/800, the line 15/400, the link 47.8 by 18.2 (47.7 by 18.2), 20px under the line; the panel 600 by 239.8. Not device-verified; no screen reader run; nothing built.

## 11. The fourth round 4 amendment (README decision 47; approved by Mark 2026-12-15, `look-state-block-narrow-column`, "approve")

Drawn on `round-4-narrow-state-block.html` (canvas board `R4_BlockNarrow`). Targets: the panels tagged "Proposed"; "As built · a column of 560 · for comparison only" is not. The board's section "As StateBlock.css would carry it" holds the rule; take it from the file. Existing tokens only. Phase 17's: built before This device shows under 724; no build follows now.

- 47 · Under 724 (`max-width: 723.98px`) `.sc-state` is `width: auto`, `max-width: var(--app-col-page)`, a grid of `auto minmax(0, 1fr)` with `row-gap: var(--gap-s)`; its `.sc-btn` stands in the second column, `justify-self: start`, under the words. From 724 up nothing changes.
- Measured (WebKit, Chrome in brackets): 638 by 154.7 in a column of 638, 560 by 154.7 at 560, 335 by 154.7 at 335, the action 107.9 by 44 (108.1 by 44), 0px between its left edge and the words'; 335 by 143.7 with no action; as built 640 by 98.7 in a column of 560, 80px past it. Not device-verified: measured with the narrow rules forced into a plain page, not in a narrow window; nothing built.

Section 7's sample step on `round-3-amendment.html` reads "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." since 2026-12-15 (README decision 48); no rule of section 7 changes.

## 12. The Phase 18 amendment (README decision 49; approved by Mark 2026-12-28, `look-p18-draft-version-gone`)

Drawn on sketch 022, `../022-leaving-a-device/draft-version-gone.html` (board `P18_Draft`, parts 2, 3 and 6) and used on `browser-names.html` there; no file in this folder. Target: every row; the board's words "Proposed" and "Not approved" are history. No new token. Built before the screens that need it (Phase 18).

- 49 · Entry row, more under its line: `div.sc-entry__more`, the last child of `li.sc-entry`, `grid-column: 1 / -1`, `margin-top: var(--gap-s)`. Left out of the markup when there is nothing more. In `EntryRow.css`.
- What it holds, as drawn: `p.sc-body`, `dl.sc-state__entries` and `div.sc-acts` with an Outline button; or `ul.sc-entry__lines` (margin 0, padding 0, no bullets) with a `p.sc-body` in each `li`; or an In-place choice (`.sc-entry__more .sc-choice`: `width: auto`, `margin-top: 0`), alone or `--gap-s` under the lines.
- The control that opens it is the row's Word with `aria-expanded`; its words change and focus stays on it.
- Measured (WebKit, Chrome in brackets): closed 640 by 70, as built; open with four words 640 by 288.5, with fourteen 640 by 776; with three lines 640 by 149.5; "Show words" 90 by 18.2 (90.5 by 18.2), tap area 90 by 44 (90.5 by 44). Not device-verified; not drawn under 724; no screen reader run; nothing built.
