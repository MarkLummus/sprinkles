// 13-05: the spec for sketch 018's sheet-looks board, read by 13-board-check.mjs. A cell is held to the
// board cell of the same section and index; a live entry names the board cell it is held to at each
// state. The board's other sections are not targets and are named below (CONTRACT section 1).
export default {
  board: '.planning/sketches/018-control-library/sheet-looks.html',
  stem: 'sheet-looks',
  sections: [
    {
      title: 'Link · Sheet look',
      cells: [2, 3, 4, 5, 6],
      notTargets: [
        { cell: 0, reason: 'as built: the no recipe found page, not swapped (COMP-04)' },
        { cell: 1, reason: 'as built: its focus ring today' },
      ],
      tagMap: [
        {
          cell: 6,
          from: 'a',
          to: 'span',
          reason: 'Current is not a link (the board: "Bold ink, no underline, not a link")',
        },
      ],
      live: [{ id: 'link-sheet', rest: 2, hover: 3, pressed: 4, focus: 5 }],
    },
  ],
  notTargets: [
    { title: 'Step 1 · what stands on Sheet ground, measured', reason: 'measurements of the build as it is' },
    { title: 'Fold row · Sheet look, as built', reason: 'the Fold row is designed and not built (roadmap decision 17)' },
    {
      title: 'Heading · Sheet look, already drawn',
      reason: "the Sheet's Heading is drawn from the build and not changed in v2.1 (CONTRACT section 1)",
    },
    { title: 'No Sheet look', reason: 'a note, nothing drawn' },
  ],
};
