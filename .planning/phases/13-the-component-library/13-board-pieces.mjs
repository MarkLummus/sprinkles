// 13-04: the spec for sketch 018's page-pieces board, read by 13-board-check.mjs. A cell is held to
// the board cell of the same section and index; a live entry names the board cell it is held to at
// rest. Later plans add the sections they draw to this spec.
export default {
  board: '.planning/sketches/018-control-library/page-pieces.html',
  stem: 'page-pieces',
  // Phase 14.1 D-10: the /components Steps specimens quote the policy's step 3, whose host moved to
  // sprinkl.es (D-07, Mark 2026-12-03). Sketch 018 stays as approved, so its words are substituted before
  // measuring, as D-09 does for sketch 019. The count is how many times the board says the old host.
  words: [
    {
      from: 'sprinkles.marklummus.com',
      to: 'sprinkl.es',
      count: 4,
      reason:
        "Phase 14.1 D-10: the /components Steps specimens quote the policy's step 3, whose host moved to sprinkl.es (D-07, Mark 2026-12-03); sketch 018 stays as approved, so its words are substituted before measuring, as D-09 does for sketch 019",
    },
  ],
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
      title: 'Reading layout · amendment, approved by Mark 2026-11-30',
      cells: [2, 3, 8],
      elements: '.sc-h1, .sc-date, .sc-steps, .sc-step, .sc-step__n, .sc-step__lead, .sc-body',
      skips: [
        {
          cell: 8,
          element: '.sc-h1, .sc-date',
          check: 'width',
          reason:
            'the board sets style="padding:0;width:520px" on this .sc-read (board chrome), so the title and date line are 520 wide there and as wide as the gallery column here',
        },
      ],
      notTargets: [
        { cell: 0, reason: 'before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)' },
        {
          cell: 1,
          reason:
            'a bare Reading layout column with a section heading, two paragraphs and no title (board chrome style padding:0;width:600px). The library Reading layout always carries its title and date line, so decision 38 is held in place on /privacy against sketch 019 R2_Policy by 14-policy-conform.mjs (plan 14-02)',
        },
        {
          cell: 4,
          reason:
            'a bare Reading layout column with a section heading, a paragraph, Steps and a paragraph, no title (board chrome style padding:0;width:600px). The library Reading layout always carries its title and date line, so decision 38 is held in place on /privacy against sketch 019 R2_Policy by 14-policy-conform.mjs (plan 14-02)',
        },
        { cell: 5, reason: 'before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)' },
        { cell: 6, reason: 'before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)' },
        {
          cell: 7,
          reason:
            "the focused Page title is not a Tab stop, and this engine reaches focus only by Tab. Decision 40's ring clearance is measured by tests/components-ring.test.js on reading-live (plan 14-01 Task 3) and on /privacy by 14-policy-conform.mjs (plan 14-02)",
        },
      ],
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
