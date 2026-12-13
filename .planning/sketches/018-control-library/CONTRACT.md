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
