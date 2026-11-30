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
      cells: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16],
      notTargets: [{ cell: 11, reason: 'as built: the one ring, 2px off' }],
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
        { id: 'link-inline', target: '.sc-link', rest: 6, hover: 7, pressed: 8, focus: 9 },
        { id: 'link-inline-wrapped', target: '.sc-link', focus: 10 },
        { id: 'link-back', rest: 13, hover: 14, pressed: 15, focus: 16 },
      ],
    },
  ],
  notTargets: [],
};
