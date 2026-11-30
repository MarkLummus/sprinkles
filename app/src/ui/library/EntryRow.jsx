// The library Entry list and Entry row (Phase 13, COMP-01): one thing in a list. What it is (15/600), what
// happened in a plain sentence (15/400, secondary text), and what can be done at the right, which the
// caller gives as `actions` (the board: a Standalone link and one Word). A row with no actions draws no
// action group. A divider sits above each row and under the last. Every word is the caller's (D-16); a
// caller chooses words and actions, never a class or a style (D-07). Where focus goes when a row is
// removed is the page's to move (the board: to the next row's link, or the section's heading when none is
// left).
import './EntryRow.css';
import { Body } from './Body.jsx';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function EntryList({ children, className, style }) {
  return <ul className="sc-entries">{children}</ul>;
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
