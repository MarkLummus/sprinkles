// 16-04: the spec for sketch 018's round-4 Bar list board (decision 45), read by 13-board-check.mjs beside
// 13-board-actions.mjs. A cell is held to the board cell of the same section and index; a live entry names
// the board cell it is held to at rest, hover, pressed and focus.
//
// The runner drives a live element through rest, hover, pressed and focus only (13-board-check.mjs, "Live")
// and never clicks Tools, so the live Bar list is held at those four states on its Tools button
// (target: '.sc-barbtn' under the wrapper that carries data-live). The open list and the current Search row
// are held by the stills, each rendered with open true and the row's current prop (BarList is controlled);
// the opening itself is proved by BarList.test.jsx. Every Search row on /components leads to /components, not
// to the board's /search; the runner does not compare an href.
export default {
  board: '.planning/sketches/018-control-library/round-4-bar-list.html',
  stem: 'round-4-bar-list',
  sections: [
    {
      title: '45 · The Bar list · proposed',
      cells: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      live: [{ id: 'barlist', target: '.sc-barbtn', rest: 0, hover: 1, pressed: 2, focus: 3 }],
    },
  ],
  notTargets: [
    {
      title: 'Opening it, moving through it, closing it',
      reason: "the board's steps: held by BarList.test.jsx (Enter, Space, Tab, Shift+Tab, Escape, a tap outside, choosing a row)",
    },
    {
      title: 'The Tab path on the iPad',
      reason: 'text: the Tab path, held by BarList.test.jsx; the iPad itself is a device check, not a still',
    },
    {
      title: 'What a screen reader hears',
      reason: "text: the roles and states are held by BarList.test.jsx (aria-expanded, aria-controls only while open, list, aria-current)",
    },
    {
      title: 'As BarList.css and BarList.jsx would carry it',
      reason: 'text: the proposed rules and markup, ported into BarList.css and BarList.jsx and held by the stills',
    },
    {
      title: 'Measured',
      reason: "text: the board's own measurements; the runner measures the stills against the board directly",
    },
  ],
};
