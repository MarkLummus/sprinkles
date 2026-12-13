// The Bar list (Phase 16, sketch 018 decision 45, COMP-01, D-09): a Bar button that opens a plain list of bar
// tools under it. A disclosure, not an app menu: the button says whether it is open (aria-expanded) and
// names the list (aria-controls) only while the list is there; the list is a link and buttons that Tab
// walks in order. No arrow keys. The bar from 1099 down uses it for Search, Import and Export (plan 16-12);
// this plan only puts the piece in the library.
//
// It is controlled: the caller holds `open` and hears every change through onOpenChange. The caller passes
// the Tools button's icon name and words, and the rows; never a class or a style (COMP-01, D-07). A row is
// { icon, words, to, current, onPress, state }: a row with `to` is a link (aria-current when it is where you
// are), a row with onPress is a button; `state` forces a row's look (hover, pressed or focus) and is the
// specimens' hook only, as data-state is on every library piece. Closed, the list is left out of the markup.
//
// Every link and button carries a literal tabIndex={0} after any spread: WebKit without Safari's
// tab-to-highlight preference (every browser on the iPad) Tabs only into controls that carry an explicit
// tabindex. Why: .planning/notes/2026-10-01-engineering-notes.md. The rows' raw buttons are why this file
// is on tabindex-scan.test.js's SHARED_CONTROL_FILES (decision 45), as BarButton.jsx is for its own.
//
// React 19 passes ref as an ordinary prop; it is named here and handed to the Tools button, as is every
// other prop the caller passes (data-state, data-live): the wrapper div carries nothing from the caller.
import { useId } from 'react';
import { Link as RouterLink } from 'react-router';
import { BarButton } from './BarButton.jsx';
import './base.css';
import './BarList.css';

// The shell's own drawings (24 viewBox, 1.5 stroke, no fill), copied from the board.
const ROW_ICONS = {
  search: (
    <>
      <circle cx="10" cy="10" r="6" />
      <line x1="15" y1="15" x2="21" y2="21" />
    </>
  ),
  import: (
    <>
      <path d="M12 3v12" />
      <path d="M7 10l5 5 5-5" />
      <path d="M4 19h16" />
    </>
  ),
  export: (
    <>
      <path d="M12 15V3" />
      <path d="M7 8l5-5 5 5" />
      <path d="M4 19h16" />
    </>
  ),
};

function RowIcon({ name }) {
  const drawing = ROW_ICONS[name];
  if (!drawing) throw new Error(`BarList: unknown row icon "${name}"; use ${Object.keys(ROW_ICONS).join(', ')}`);
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {drawing}
    </svg>
  );
}

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function BarList({ ref, icon, label, rows, open, onOpenChange, className, style, ...rest }) {
  const listId = useId();
  return (
    <div className="sc-barlist">
      <BarButton
        ref={ref}
        icon={icon}
        {...rest}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => onOpenChange(!open)}
      >
        {label}
      </BarButton>
      {open && (
        <ul className="sc-barlist__list" id={listId} role="list">
          {rows.map((row) => (
            <li key={row.words}>
              {row.to ? (
                <RouterLink
                  to={row.to}
                  aria-current={row.current ? 'page' : undefined}
                  data-state={row.state}
                  className="sc-ring sc-baritem"
                  tabIndex={0}
                >
                  <RowIcon name={row.icon} />
                  {row.words}
                </RouterLink>
              ) : (
                <button type="button" className="sc-ring sc-baritem" onClick={row.onPress} data-state={row.state} tabIndex={0}>
                  <RowIcon name={row.icon} />
                  {row.words}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
