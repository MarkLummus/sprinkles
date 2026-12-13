// The Bar button (Phase 15, sketch 018 decision 41, COMP-01, D-15): an action in the shell bar. The Bar
// status item is a link that leads to its page; Update does something, so it is a button, drawn as the
// status item is drawn: an icon in the shell's icon grammar, the caller's words, no border, no fill. It
// stands beside ui/Button.jsx and never renders or imports it.
//
// The caller passes an icon name and words; never a class or a style (D-07). The library has no disabled
// state (D-04) and a button is never where you are, so there is no current state either.
//
// Where it sits: the bar's Tab order is Places, Sprinkles, the status item (Phase 17), Update, Search,
// Import, Export. tabIndex={0} is literal and sits after the prop spread so no caller can drop the
// button out of that order: WebKit without Safari's tab-to-highlight preference (every browser on the
// iPad) Tabs only into controls that carry an explicit tabindex. Why:
// .planning/notes/2026-10-01-engineering-notes.md. React 19 passes ref as an ordinary prop, so it goes
// straight to the native element.
//
// Busy holds the pressed look with the caller's label. A busy button drops the caller's onClick, so a
// second press, Enter or Space does not run the action again (T-15-11).
import './base.css';
import './BarButton.css';

// The icons (24 viewBox, 1.5 stroke, no fill): Update is a circle with an arrow at its end; Tools (Phase 16,
// decision 45) is three lines, the button the Bar list opens from.
const ICONS = {
  update: ['M19 12a7 7 0 1 1-2.05-4.95', 'M17 3.3v3.75h-3.75'],
  tools: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
};

// className, style and disabled are taken out and never applied (COMP-01, D-07, D-04).
// eslint-disable-next-line no-unused-vars
export function BarButton({ ref, icon, busy = false, onClick, className, style, disabled, children, ...rest }) {
  const paths = ICONS[icon];
  if (!paths) throw new Error(`BarButton: unknown icon "${icon}"; use ${Object.keys(ICONS).join(', ')}`);
  return (
    <button
      ref={ref}
      type="button"
      {...rest}
      className="sc-ring sc-barbtn"
      onClick={busy ? undefined : onClick}
      aria-busy={busy ? 'true' : undefined}
      data-busy={busy ? '' : undefined}
      tabIndex={0}
    >
      <svg className="sc-barbtn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      {children}
    </button>
  );
}
