# Canvas generators

Boards on the Claude Design canvases are made by the generators in this folder: edit the generator, regenerate, snapshot the approved boards into `.planning/sketches/NNN/`, then publish. Never hand-edit a board or a snapshot. Mark saves the canvas constantly, so read the artifact root (`project/canvas.json`) right before every publish and publish only the changed boards; never force.

## The three canvases

| Canvas | URL | Holds |
|---|---|---|
| Sprinkles (active) | https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq | approved boards and boards still in play; pages newest first; 70 boards on 13 pages since the sort of 2026-11-22, with no destination label or suffix left |
| Sprinkles Concepts | https://claude.ai/artifact/KiuMAYehfBgE4cUjZmNfmU | ideas still to be discussed (the Recipe book, Idea log and Kitchen places, Ask an expert); 13 boards since the move pass of 2026-11-21 |
| Sprinkles Archive | https://claude.ai/artifact/1zrdQBJ57GkypsiDdgCBxB | boards and ideas not chosen: superseded drafts, rejected alternatives, option boards whose decision went another way; 115 boards since the four move passes of 2026-11-21 and 2026-11-22 |

Rule: a board moves between canvases only on Mark's word: he approves its home in `CANVAS-INVENTORY.md`, or names the page to be processed on Mark's List or on the canvas. The first move pass ran on 2026-11-21 for nine pages (`look-canvas-inventory-r4`), the second on 2026-11-22 for the seven pages with no kept board and the third the same day for the two pages Mark had named Archive, and the fourth for the last eight marked boards, after which every Keep, To Keep and To Archive label and the "(Keep)" suffix came off (all three on his word in chat). The sort is done: nothing is left to move; `CANVAS-INVENTORY.md` holds what moved and what is still to do.

The layout by destination and the move pass have their own generators: `pagemoves.py` (2026-11-21, version 533: on each mixed page the leaving boards stand apart under Keep, To Archive and To Concepts labels, and a page that leaves whole carries its destination in its name; it reads the homes from the inventory) and `movepass.py` (the plan, the destination indexes and the active index without what left; the nine pages of 2026-11-21 by default, the seven whole pages of 2026-11-22 with `MOVEPASS=2`, the two pages named Archive with `MOVEPASS=3`, the last eight boards and the labels with `MOVEPASS=4`). Both are index-only; board files are copied with the Artifact tool as below.

## Which generator feeds which page (active canvas)

| Page | Generator(s) |
|---|---|
| v2.1 control library | `controls.py` (`controls-measure.mjs` and `controls-capture.mjs` against a scratch build of main at 85d8b2ab, WebKit; `controls-board-measure.mjs`, WebKit with a Chrome cross-check; the focus ring's `controls-focus-probe.mjs` against the build and `controls-ring-measure.mjs` against the boards, both engines; `controls-ring-sweep.mjs` lists every focus ring on the boards with its computed corner, both engines, into `controls-ring-sweep.json`); four boards, `LIB_Actions`, `LIB_Forms`, `LIB_Pieces` and `LIB_Sheet`, drawn 2026-11-29 for v2.1 design round 1 (COMP-02), settled the same day to Mark's answers on the boards (`decide-v21-lib-...`; the note `.planning/notes/2026-11-29-v21-control-inventory-draft.md`) and approved by Mark 2026-11-29 (`look-v21-control-library-settled`, `decide-v21-lib-sheet-link-and-fold-states`); canvas version 606; kept as generated under `boards/`; snapshot `snapshot018.py` into `.planning/sketches/018-control-library/` |
| Phone in landscape | `landscape.py` (`landscape-capture.mjs` against a scratch build of main at 3adfd27e whose 724 rung also holds in a short window, WebKit and Chrome; `landscape-measure.mjs`); four boards, `PL_Places`, `PL_Recipe`, `PL_Pens` and `PL_Choices`, drawn 2026-11-27 for Mark's two answers of that day and not approved (sketch 011 decision 60; `decide-phone-landscape-760-rung`); kept as generated under `boards/` until approved |
| Phase 12 version pen: step order | `p12pm.py` (`p12pm-capture.mjs` against a scratch build of main at 65678e4f, WebKit and Chrome; `p12pm-measure.mjs`), snapshot `snapshot017.py`; two boards, `P12_PenStepOrder` and `P12_StepOrderShown`, drawn 2026-11-23 for `bug-p11-pen-steps-no-reorder` and not approved (sketch 017; `decide-p12-pen-order-scope`, `decide-p12-pen-order-mark`, `look-p12-pen-step-order`) |
| Phase 12 entry points, pen preview and row controls (Gate 2) | `p12g2.py` (`p12g2-capture.mjs`, `p12g2-measure.mjs`; the redrawn row controls start from `p12g2c-capture.mjs`), snapshot `snapshot016.py`; approved by Mark 2026-11-21 (`look-p12-phone-entry-points`, `decide-p12-desk-page-words` A, `look-p12-pen-preview-step`, `look-p12-row-controls-r3`, `decide-p12-add-step-place` A); `P12G2_RowControls` was redrawn twice that day before approval; the generator also titles the six earlier boards it overrides in part as "Part leftover" (`LEFTOVERS`). The three round-two redraws of 2026-11-22 (`P12R2_HomeDraft`, `P12R2_DeskLine`, `P12R2_PickerWhere`; a second row on the page, waiting on Mark) are `p12r2.py` (`p12r2-capture.mjs` against a build of the round-two commit, `p12r2-measure.mjs`), which imports `p12g2.py` and leaves its boards alone; same snapshot script. Round three, 2026-11-23, in the same generator, recaptured from a scratch build of 990076a0: `P12R2_DeskLine` redrawn with the decided words ("in a wider window"), `P12R2_HomeDraft` redrawn (the sentence on the row too), and two new boards, `P12R3_PickerAfterRow` (replaces `P12R2_PickerWhere`, which the generator no longer makes and retitles "Replaced") and `P12R3_PenTarget`; the picker was probed on the built page by `p12r3-picker-probe.mjs` |
| Phase 12 own scales and problems (Gate 1) | `p12.py` (`p12-capture.mjs`, `p12-measure.mjs`), snapshot `snapshot015.py`; the printed Low to high row's redraw approved by Mark 2026-11-15 (`look-p12-printed-row-ends-only`) |
| Ultra-wide | `ultrawide.py` (`ultrawide-capture.mjs`, `ultrawide-measure.mjs`; the survey note `.planning/notes/2026-10-26-ultra-wide-survey.md`) |
| Page notice shape | `noticeshape.py` (`noticeshape-capture.mjs`, `noticeshape-measure.mjs`, `noticeshape-options.json`; screenshots `noticeshape-shots/`) |
| Phase 11 steps, structure and save | `p11.py` (`p11-measure.mjs`), snapshot `snapshot014.py` |
| Log column rhythm | `p-rhythm.py` (`p-rhythm-measure.mjs`), `p-ladder.py` (`p-ladder-measure.mjs`), `p-pen-rhythm.py` (`p-pen-rhythm-capture.mjs`, `p-pen-rhythm-measure.mjs`; the control-size row's real-app probe `p-pen-rhythm-size-probe.mjs`, screenshots `p-pen-rhythm-shots/`); a board still in play is kept as generated under `boards/` until Mark approves it and it is snapshotted |
| Phase 10 creation editor | `p10.py` (`p10-run.sh`, `p10-measure.mjs`, `p10-restyle.py`), snapshot `snapshot013.py` |
| Phase 9 places | `places.py`, snapshot `snapshot012.py` |
| Phase 4 screens | `phase4screens.py` |
| Recipe-declared items | `declared.py`, `declared-canvas.py` |
| Print method | `sheetpages.py`, `method.py`, `p4print-canvas.py` |
| Print formats | `printstart.py`, `logforms.py`, `markone.py`, `markone-canvas.py`, `p4print-canvas.py`, snapshot `snapshot010.py` |
| Recipe route 03.5 | `gen.py` then `final.py` (final overwrites the route boards), and the option generators that name `page-13` (`pen.py`, `phone.py`, `showchanges.py`, `perstep.py`, `bys.py`, …) |
| Recipe route 03.5 concepts | `bysb.py` and the option generators that name `page-14` |
| Print formats superseded, Superseded print drafts | `printstart.py` (kept as superseded) |
| Home, Main, Recipe, Recipe History, Notebook, Recipe book, Idea log, Ingredients, Kitchen | hand-written boards from the first canvas session (2026-09-19 to 21); no generator |

## Moving a board to another canvas (the move pass, after approval)

A board is HTML, and the Artifact tool's `files` map copies another artifact's published files server side only for non-HTML files, so each board moves by hand:

0. An upload (`/_blob/<id>`) resolves only on its own canvas, and an uploaded stylesheet can name another upload (the app stylesheet names the Caveat font). Copy each upload a moving board names to the destination (`publish`, `asset: true`, `from_url`, `asset_ids`), upload a copy of any stylesheet with its inner address repointed, and repoint the addresses in the board copies. Nothing else in a board changes.
1. Read the source canvas's `project/canvas.json` (the board's frame, `page` and title) and the board with `action: read`, `path: project/<Board>.dc.html`, `out_dir` in the scratchpad; any uploaded image it names (`/_blob/<id>`, Mark's Concepts boards) is read by its id as `path` and re-uploaded to the destination canvas with `publish`, `asset: true`, and the `src` repointed to the new `/_blob/` url.
2. Read the destination canvas's `project/canvas.json` (or write a new one with `createdOnFiles` for an empty canvas), add the board's entry (frame, `page`, `title`) and its name in `order`, add its page to `pages` when new, and publish the index with the board file in `files` under the same `project/` path, `root` the scratch folder.
3. Only then remove it from the source: read the source index again, take the entry out of `boards` and `order` (and its page from `pages` when the page is empty), and publish the index with `"project/<Board>.dc.html": null` in `files`. One canvas write at a time; the source index last so nothing is lost if a publish is refused.
4. Notes (titles and stickies) travel in the index's `notes` with their `page`; copy the ones on a moved page.

Record each move in `CANVAS-INVENTORY.md` (a Moved column) and in the sketch README that cites the board.
