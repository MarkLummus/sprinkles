// The library Entry list and Entry row (Phase 13, COMP-01): one thing in a list. What it is (15/600), what
// happened in a plain sentence (15/400, secondary text), and what can be done at the right, which the
// caller gives as `actions` (the board: a Standalone link and one Word). A row with no actions draws no
// action group. A divider sits above each row and under the last. Every word is the caller's (D-16); a
// caller chooses words and actions, never a class or a style (D-07). Where focus goes when a row is
// removed is the page's to move (the board: to the next row's link, or the section's heading when none is
// left).
//
// A double press on a Word must clear one row, not two. The first press removes its row, the row below
// moves up, and that row's Word, with its 44px hit area (decision 32), lies under the press point. So the
// list holds a pointer press that comes within 500 ms of the previous pointer press on a Button in the
// list, and each such press restarts the window. Keyboard presses (click detail 0) and links are never
// held. The click count is not relied on, because an iPad tap's count is not known to be 2. This came from
// the 2026-11-30 state machine audit, item N1.
import { useRef } from 'react';
import './EntryRow.css';
import { Body } from './Body.jsx';

const DOUBLE_PRESS_MS = 500;

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function EntryList({ children, className, style }) {
  const lastPress = useRef(-Infinity);
  const hold = (event) => {
    if (event.detail === 0) return;
    if (!event.target.closest('button')) return;
    const now = performance.now();
    const held = now - lastPress.current < DOUBLE_PRESS_MS;
    lastPress.current = now;
    if (held) event.stopPropagation();
  };
  return <ul className="sc-entries" onClickCapture={hold}>{children}</ul>;
}

// eslint-disable-next-line no-unused-vars
export function EntryRow({ what, happened, actions, className, style }) {
  return (
    <li className="sc-entry">
      <div>
        <p className="sc-entry__what">{what}</p>
        <Body quiet>{happened}</Body>
      </div>
      {actions ? <span className="sc-entry__acts">{actions}</span> : null}
    </li>
  );
}
