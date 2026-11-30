// 13-03: the spec for sketch 018's actions-and-places board, read by 13-board-check.mjs.
// A cell is held to the board cell of the same section and index; a live entry names the board
// cell it is held to at rest, hover, pressed and focus. A busy button under the pointer keeps the
// Busy cell's look (port rule 3b), so its hover is held to the Busy cell too.
export default {
  board: '.planning/sketches/018-control-library/actions-and-places.html',
  stem: 'actions-and-places',
  sections: [
    {
      title: 'Button · Filled',
      cells: [0, 1, 2, 3, 4, 5, 6],
      live: [
        { id: 'btn-filled', rest: 0, hover: 1, pressed: 2, focus: 3 },
        { id: 'btn-filled-busy', rest: 4, hover: 4 },
      ],
    },
    {
      title: 'Button · Outline',
      cells: [0, 1, 2, 3, 4, 5, 6, 7],
      live: [
        { id: 'btn-outline', rest: 0, hover: 1, pressed: 2, focus: 3 },
        { id: 'btn-outline-busy', rest: 4, hover: 4 },
      ],
    },
    {
      title: 'Button · Word, and Link · Standalone: one drawing',
      cells: [3, 4, 5, 6, 7, 8, 9],
      notTargets: [
        { cell: 0, reason: "as built: the App's .text-control on paper today" },
        { cell: 1, reason: 'as built: .text-control in the log today' },
        { cell: 2, reason: 'as built: .notebook-link today' },
        { cell: 10, reason: 'for scale, as built (the board says "As built.")' },
      ],
      live: [{ id: 'word-clear', rest: 3, hover: 4, pressed: 5, focus: 6 }],
    },
    {
      title: 'Link',
      cells: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17],
      notTargets: [
        { cell: 5, reason: "Hit area: a board note that draws the Standalone link's hit area dashed (README decision 35); not drawn in the app" },
        { cell: 12, reason: 'as built: the one ring, 2px off' },
        { cell: 18, reason: "Hit area: a board note that draws the Back link's hit area dashed (README decision 35); not drawn in the app" },
      ],
      tagMap: [
        {
          cell: 4,
          from: 'a',
          to: 'span',
          reason: "Current is not a link (CONTRACT section 3; the board's note: aria-current, as the upright list's row in view is built)",
        },
      ],
      live: [
        { id: 'link-standalone', rest: 0, hover: 1, pressed: 2, focus: 3 },
        { id: 'link-inline', target: '.sc-link', rest: 7, hover: 8, pressed: 9, focus: 10 },
        { id: 'link-inline-wrapped', target: '.sc-link', focus: 11 },
        { id: 'link-back', rest: 14, hover: 15, pressed: 16, focus: 17 },
      ],
    },
    {
      title: 'Bar status item, with its five Status marks',
      cells: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
      notTargets: [
        { cell: 23, reason: 'the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13' },
        { cell: 24, reason: 'the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13' },
        { cell: 25, reason: 'the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13' },
        { cell: 26, reason: 'the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13' },
      ],
      // A Current item under the pointer keeps cell 19's look: hover and current share the subtle surface and
      // the weight stays 600. The board draws no "Current, pressed" cell; 13-10's box-stability test holds it.
      live: [
        { id: 'status-waiting', rest: 15, hover: 16, pressed: 17, focus: 18 },
        { id: 'status-attention', rest: 20, focus: 21 },
        { id: 'status-current', rest: 19, hover: 19 },
      ],
    },
  ],
  notTargets: [
    { title: 'Place · as built', reason: 'the Place is drawn from the shell as built and not built in v2.1, README decision 10' },
    {
      title: 'Tokens to add in Phase 13 · the only values on the four boards that tokens.css does not carry',
      reason: 'a table of tokens, which tokens.css carries; not a control',
    },
  ],
};
