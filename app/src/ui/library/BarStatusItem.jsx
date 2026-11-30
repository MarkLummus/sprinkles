// The Bar status item (Phase 13, COMP-01, D-17 as amended by Mark on 2026-11-30): the link that says in the
// bar what is true of this device's copy and leads to its page. It is pure. It takes a state, one of
// up-to-date, waiting, sending, offline or attention (it picks the mark; attention also draws the ink
// outline), and the caller's words as children: one or two phrases the caller joins with " · ", a count
// being part of those words. There is no count prop, no hook, no store read and no sync logic here; Phases
// 16 and 17 compose it and pass real state. Every word comes from the caller (D-16).
//
// A state is never carried by colour alone: the words say it first, then the mark's shape, and attention
// adds a 1px ink outline inside the box (README decision 9). The item never wraps.
//
// className and style are taken out and never applied (D-07); an unknown state is a caller bug and throws.
// tabIndex={0} is literal and sits after the prop spread so no caller can drop the item out of the Tab
// order: WebKit without Safari's tab-to-highlight preference (every browser on the iPad) Tabs only into
// controls that carry an explicit tabindex. Why: .planning/notes/2026-10-01-engineering-notes.md. React 19
// passes ref as an ordinary prop, so it goes straight to the element.
//
// The item is not placed in the shell bar here: placement and its Tab order are Phase 17.
import { Link as RouterLink } from 'react-router';
import { StatusMark } from './StatusMark.jsx';
import './base.css';
import './BarStatusItem.css';

const STATES = ['up-to-date', 'waiting', 'sending', 'offline', 'attention'];

// eslint-disable-next-line no-unused-vars
export function BarStatusItem({ ref, to, state, current = false, children, className, style, ...rest }) {
  if (!STATES.includes(state)) throw new Error(`BarStatusItem: unknown state "${state}"; use ${STATES.join(', ')}`);
  return (
    <RouterLink
      ref={ref}
      to={to}
      {...rest}
      data-status={state}
      aria-current={current ? 'page' : undefined}
      className="sc-ring sc-status"
      tabIndex={0}
    >
      <StatusMark kind={state} />
      {children}
    </RouterLink>
  );
}
