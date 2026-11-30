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
    {
      title: 'State block',
      cells: [0, 1, 2, 3, 4, 5, 6, 7],
      live: [{ id: 'state-live', rest: 0 }],
    },
    {
      title: 'In-place choice',
      cells: [0, 1, 2, 3],
      live: [{ id: 'choice-live', rest: 0 }],
    },
    {
      title: 'Entry row',
      cells: [0, 1, 2],
      notTargets: [
        { cell: 3, reason: "Hit areas: a board note that draws the link's and Clear's hit areas dashed (README decisions 32 and 35); not drawn in the app" },
      ],
      live: [{ id: 'entries-live', rest: 0 }],
    },
    {
      title: 'State panel',
      cells: [0, 1, 2, 3],
      skips: [
        {
          cell: 0,
          element: '.sc-panel, .sc-body, .sc-count, .sc-acts',
          check: 'width',
          reason:
            'the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page\'s own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column',
        },
        {
          cell: 1,
          element: '.sc-panel, .sc-body, .sc-count, .sc-acts',
          check: 'width',
          reason:
            'the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page\'s own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column',
        },
        {
          cell: 2,
          element: '.sc-panel, .sc-body, .sc-count, .sc-acts',
          check: 'width',
          reason:
            'the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page\'s own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column',
        },
        {
          cell: 3,
          element: '.sc-panel, .sc-body, .sc-count, .sc-acts',
          check: 'width',
          reason:
            'the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page\'s own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column',
        },
      ],
      live: [{ id: 'panel-live', rest: 2 }],
    },
    {
      title: 'Result line',
      cells: [0, 1, 2, 3, 4, 5],
      tagMap: [{ cell: 4, from: 'span', to: 'p', reason: 'the board draws the line as a span inside an inline-flex span; ResultLine renders a p' }],
    },
    {
      title: 'Page notice · as built',
      cells: [0, 1, 2],
      elements: '.page-status',
    },
    {
      title: 'Reading layout',
      cells: [0],
      live: [{ id: 'reading-live', rest: 0 }],
    },
    {
      title: 'Announcer',
      cells: [],
    },
  ],
  notTargets: [
    {
      title: 'Fold row · App look',
      reason: 'the Fold row is designed and not built, roadmap decision 17; the built fold rows do not change, COMP-04',
    },
  ],
};
