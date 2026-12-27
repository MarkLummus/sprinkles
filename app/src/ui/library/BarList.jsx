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
// Closing, in the board's words (round-4-bar-list.html, "Opening it, moving through it, closing it"):
// - Enter, Space or a tap on Tools opens it with focus kept on Tools; Tab walks the rows in the DOM order,
//   Shift+Tab from Search returns to Tools with the list open, and focus moving to anything outside the
//   component (Tab past Export, Shift+Tab from Tools) closes it. A focusout with no relatedTarget does not:
//   on WebKit a tap on a button blurs the focused element with none, so taps outside close it through a
//   pointerdown listener on document instead. A tap outside leaves focus where the tap puts it. When it
//   lands on nothing that takes focus, the browser's own focus step for the press comes at its mousedown
//   (after touchend on touch) and moves focus to the body, which undoes any focus given at pointerdown. So
//   the piece puts focus on Tools when that press ends (its mouseup), and only if focus is then on nothing
//   (16-UI-REVIEW finding 3). That wait lasts one press: pointercancel (the press became a scroll), the next
//   pointerdown and unmounting all drop it.
// - Escape with focus on Tools or in the list closes it and puts focus on Tools. The listener stands on
//   document in the capture phase and stops the event there, as the Places fly-out's does (Shell.jsx), so
//   RecipePage's bubble-phase pen listener never sees it and an untouched pen stays open (review K14).
//   With focus elsewhere it does nothing. Both listeners stand only while the list is open.
// - Choosing Search where you are (its row is `current`) closes it and puts focus on Tools: the page does not
//   change, so there is no arrival to keep, and the row leaving the markup would drop focus on the body
//   (audit probe 37). From another page choosing Search closes it, and focus is the Search page's own
//   arrival. Choosing Import or Export closes it before onPress runs and leaves focus on Tools. No arrow keys.
//
// Every link and button carries a literal tabIndex={0} after any spread: WebKit without Safari's
// tab-to-highlight preference (every browser on the iPad) Tabs only into controls that carry an explicit
// tabindex. Why: .planning/notes/2026-10-01-engineering-notes.md. The rows' raw buttons are why this file
// is on tabindex-scan.test.js's SHARED_CONTROL_FILES (decision 45), as BarButton.jsx is for its own.
//
// React 19 passes ref as an ordinary prop; it is named here and handed to the Tools button, as is every
// other prop the caller passes (data-state, data-live): the wrapper div carries nothing from the caller.
import { useEffect, useId, useRef } from 'react';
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

// What a tap can land on and leave focus with.
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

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
export function BarList({ ref, icon, label, rows, open, onOpenChange, className, style, ...rest }) {
  const listId = useId();
  const rootRef = useRef(null);
  // The Tools button is the wrapper's first child.
  const focusTools = () => rootRef.current?.firstElementChild?.focus();
  // The remover of a restore that waits for the end of an outside press (null when none).
  const restoreRef = useRef(null);
  function dropRestore() {
    restoreRef.current?.();
    restoreRef.current = null;
  }
  function armRestore() {
    dropRestore();
    function onMouseUp() {
      if (!document.activeElement || document.activeElement === document.body) focusTools();
      dropRestore();
    }
    document.addEventListener('mouseup', onMouseUp, true);
    document.addEventListener('pointercancel', dropRestore, true);
    document.addEventListener('pointerdown', dropRestore, true);
    restoreRef.current = () => {
      document.removeEventListener('mouseup', onMouseUp, true);
      document.removeEventListener('pointercancel', dropRestore, true);
      document.removeEventListener('pointerdown', dropRestore, true);
    };
  }

  // Crossing 1100 or 724 unmounts Tools: no listener may be left waiting.
  useEffect(() => dropRestore, []);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key !== 'Escape' || !rootRef.current?.contains(document.activeElement)) return;
      event.stopPropagation();
      onOpenChange(false);
      focusTools();
    }
    function handlePointerDown(event) {
      const root = rootRef.current;
      if (!root || root.contains(event.target)) return;
      const focusWasInside = root.contains(document.activeElement);
      onOpenChange(false);
      if (focusWasInside && !event.target.closest?.(FOCUSABLE)) {
        // Now, so focus is off a row before the list leaves the markup and holds if the press becomes a
        // scroll; and again at the press's mouseup, after the browser's own focus step.
        focusTools();
        armRestore();
      }
    }
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
    // armRestore reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onOpenChange]);

  function handleBlur(event) {
    const next = event.relatedTarget;
    if (open && next && !event.currentTarget.contains(next)) onOpenChange(false);
  }

  function choose(row) {
    onOpenChange(false);
    row.onPress?.();
    focusTools();
  }

  return (
    <div ref={rootRef} className="sc-barlist" onBlur={handleBlur}>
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
                  onClick={() => {
                    onOpenChange(false);
                    if (row.current) focusTools();
                  }}
                  tabIndex={0}
                >
                  <RowIcon name={row.icon} />
                  {row.words}
                </RouterLink>
              ) : (
                <button
                  type="button"
                  className="sc-ring sc-baritem"
                  onClick={() => choose(row)}
                  data-state={row.state}
                  tabIndex={0}
                >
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
