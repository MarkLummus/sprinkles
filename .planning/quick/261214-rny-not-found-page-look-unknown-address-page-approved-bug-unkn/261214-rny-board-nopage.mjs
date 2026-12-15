// Quick 261214-rny: the spec for sketch 018's round-4-no-page-panel.html (decision 46, the State panel's
// fifth variant, no page at this address), read by 13-board-check.mjs beside 13-board-pieces.mjs. A cell is
// held to the board cell of the same section and index. Cells 1 to 3 are targets; cell 0 is not drawn.
const WIDTH_SKIP_REASON =
  'the board stands each panel in a 600-wide block (board chrome), while /components stands it in the 640 column with the other four, so the panel and the block children that fill it are 40 px wider';

export default {
  board: '.planning/sketches/018-control-library/round-4-no-page-panel.html',
  stem: 'round-4-no-page-panel',
  sections: [
    {
      title: '46 · State panel, a fifth variant: no page at this address · proposed',
      cells: [1, 2, 3],
      notTargets: [
        {
          cell: 0,
          reason:
            'a still in an inert stage cannot hold focus, and StatePanel takes no prop that would force the title\'s focused look (decision 46: no new prop); the focused Page title is page-pieces Heading cell 6, and the built page is held to sketch 021\'s nf1, whose title is focused',
        },
      ],
      skips: [1, 2, 3].map((cell) => ({
        cell,
        element: '.sc-panel, .sc-body, .sc-acts',
        check: 'width',
        reason: WIDTH_SKIP_REASON,
      })),
    },
  ],
  notTargets: [],
};
