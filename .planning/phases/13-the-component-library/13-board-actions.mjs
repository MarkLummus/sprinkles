// 13-03: the spec for sketch 018's actions-and-places board, read by 13-board-check.mjs.
// A cell is held to the board cell of the same section and index; a live entry names the board
// cell it is held to at rest. Plan 13-11 adds the live hover, pressed and focus cells.
export default {
  board: '.planning/sketches/018-control-library/actions-and-places.html',
  stem: 'actions-and-places',
  sections: [{ title: 'Button · Filled', cells: [0], live: [{ id: 'btn-filled', rest: 0 }] }],
  notTargets: [],
};
