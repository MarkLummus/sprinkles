// 15-03: the spec for sketch 018's round-3 amendment board, read by 13-board-check.mjs beside
// 13-board-actions.mjs. A cell is held to the board cell of the same section and index; a live entry
// names the board cell it is held to at rest, hover, pressed and focus. A busy button under the pointer
// keeps the Busy cell's look, so its hover is held to the Busy cell too. The board's words "proposed" and
// "Not approved" are history: the amendment was approved with round 3 (D-15, 2026-12-05).
export default {
  board: '.planning/sketches/018-control-library/round-3-amendment.html',
  stem: 'round-3-amendment',
  sections: [
    {
      title: '41 · Bar button · proposed',
      cells: [0, 1, 2, 3, 4],
      notTargets: [
        { cell: 5, reason: 'the icon drawn at 40px for reading, not a size the app draws' },
        {
          cell: 6,
          reason: "the bar's right end: the built bar is held by plan 15-07's conformance against update-offer.html",
        },
      ],
      live: [
        { id: 'barbtn', rest: 0, hover: 1, pressed: 2, focus: 3 },
        { id: 'barbtn-busy', rest: 4, hover: 4 },
      ],
    },
  ],
  notTargets: [
    {
      title: '42 · A titled block in a Reading layout · proposed',
      reason:
        "held by plan 15-08's policy-page conformance against policy-storage-and-advice.html, which draws the rule at the page's own width; /components has no stage at the board's 560",
    },
    {
      title: '43 · Arriving at a section · proposed',
      reason: "a page behaviour, held by plan 15-08's arrival check on /privacy",
    },
  ],
};
