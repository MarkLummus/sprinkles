// The library body text role (Phase 13, COMP-01, A7): p.sc-body, plain or quiet. The boards draw it
// inside the built pieces (the State block's sentence, the Advice's words), so the pieces cannot be
// built without it. A caller chooses words and quiet, never a class or a style (D-07).
import './Body.css';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function Body({ quiet = false, children, className, style, ...rest }) {
  return (
    <p {...rest} className={quiet ? 'sc-body sc-body--quiet' : 'sc-body'}>
      {children}
    </p>
  );
}
