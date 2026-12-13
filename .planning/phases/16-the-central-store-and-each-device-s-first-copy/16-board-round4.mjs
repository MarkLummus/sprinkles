// 16-16: the spec for sketch 018's round-4 amendment board (decision 44, a Reading layout with no date),
// read by 13-board-check.mjs beside 13-board-pieces.mjs. A cell is held to the board cell of the same section
// and index. The board's Proposed cell (index 1) is the target; the "As built, with an empty date line"
// cell (index 0) is for comparison only and is not drawn on /components.
export default {
  board: '.planning/sketches/018-control-library/round-4-amendment.html',
  stem: 'round-4-amendment',
  sections: [
    {
      title: '44 · A Reading layout with no date · proposed',
      cells: [1],
      notTargets: [
        {
          cell: 0,
          reason:
            'the layout as built, with an empty date line: drawn on the board for comparison only (it leaves 32 under the title), never a target',
        },
      ],
    },
  ],
  notTargets: [],
};
