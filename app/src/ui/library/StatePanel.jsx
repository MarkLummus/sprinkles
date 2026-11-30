// The library State panel (Phase 13, COMP-01, A7): stands in for a page that cannot be shown yet, in the
// page's own place under the bar, with no scrim and nothing covered. A Page title, one line of body, an
// optional count in figures and its actions. The four variants (working, done, stopped, signed out) are the
// caller's words and actions, not props. Every word is the caller's (D-16); a caller chooses words, never
// a class or a style (D-07). The title takes focus when the caller moves it there, through `titleRef`.
import './StatePanel.css';
import { Actions } from './Actions.jsx';
import { Body } from './Body.jsx';
import { Heading } from './Heading.jsx';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function StatePanel({ title, titleRef, body, count, actions, className, style }) {
  return (
    <div className="sc-panel">
      <Heading kind="page" ref={titleRef}>
        {title}
      </Heading>
      <Body>{body}</Body>
      {count ? <p className="sc-count">{count}</p> : null}
      {actions ? <Actions>{actions}</Actions> : null}
    </div>
  );
}
