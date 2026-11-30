// 13-04: the spec for sketch 018's page-pieces board, read by 13-board-check.mjs. A cell is held to
// the board cell of the same section and index; a live entry names the board cell it is held to at
// rest. Later plans add the sections they draw to this spec.
export default {
  board: '.planning/sketches/018-control-library/page-pieces.html',
  stem: 'page-pieces',
  sections: [
    {
      title: 'Heading',
      cells: [0, 1, 2, 3, 4, 5, 6, 7],
      skips: [
        {
          cell: 7,
          element: '.sc-section, .sc-section .sc-h2, .sc-section .sc-body',
          check: 'offset',
          reason: 'the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)',
        },
      ],
      live: [{ id: 'heading-section', rest: 2 }],
    },
  ],
  notTargets: [],
};
