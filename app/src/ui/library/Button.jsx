// The library Button (Phase 13, COMP-01, D-05). It stands beside ui/Button.jsx and never
// renders or imports it: the old one is a bare tab-stop carrier whose look comes from a
// caller's classes and placement rules; this one owns its look through its own sc- classes.
// The caller chooses a variant and words, never a class or a style, so no page can restyle it
// (D-07), and the library has no disabled state (D-04): a control that cannot act says so in
// words or shows busy.
//
// tabIndex={0} is literal and sits after the prop spread so no caller can drop the button out
// of the Tab order: WebKit without Safari's tab-to-highlight preference (every browser on the
// iPad) Tabs only into controls that carry an explicit tabindex. Why, and the one exemption:
// .planning/notes/2026-10-01-engineering-notes.md. React 19 passes ref as an ordinary prop, so
// it goes straight to the native element.
//
// Busy holds the pressed look with the caller's label and no spinner. With no disabled state
// to lean on, a busy button drops the caller's onClick, so a second press, Enter or Space does
// not run the action again (T-13-25).
import './base.css';
import './Button.css';
// The Word and the Standalone link are one drawing (CONTRACT section 2): the Word takes its .sc-link
// rules from the link's stylesheet and adds its own in Button.css.
import './TextLink.css';

const VARIANT_CLASS = {
  filled: 'sc-ring sc-btn',
  outline: 'sc-ring sc-btn sc-btn--outline',
  word: 'sc-ring sc-link sc-link--word',
};

// className, style and disabled are taken out and never applied (COMP-01, D-07, D-04).
// eslint-disable-next-line no-unused-vars
export function Button({ ref, type = 'button', variant = 'filled', busy = false, onClick, className, style, disabled, ...rest }) {
  return (
    <button
      ref={ref}
      type={type}
      {...rest}
      className={VARIANT_CLASS[variant] ?? VARIANT_CLASS.filled}
      onClick={busy ? undefined : onClick}
      aria-busy={busy ? 'true' : undefined}
      data-busy={busy ? '' : undefined}
      tabIndex={0}
    />
  );
}
