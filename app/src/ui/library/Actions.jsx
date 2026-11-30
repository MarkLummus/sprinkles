// The library button row (Phase 13, COMP-01, A7): the row of Buttons the In-place choice and the State
// panel share, div.sc-acts. The caller writes the order (Cancel first, the board's rule); the component
// never reorders. Built here with its first user, the In-place choice.
import './Actions.css';

export function Actions({ children }) {
  return <div className="sc-acts">{children}</div>;
}
