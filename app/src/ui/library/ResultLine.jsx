// The library Result line (Phase 13, COMP-01, A7): what a control's last press did, in words, beside the
// control. Plain is one 14/400 line (p.sc-result); advice is a short titled paragraph (div.sc-advice: a
// block Heading over body text). With no words it is left out of the markup, as the board says. The
// words and the title are the caller's (D-16); a caller chooses them and the variant, never a class or a
// style (D-07).
import './ResultLine.css';
import { Body } from './Body.jsx';
import { Heading } from './Heading.jsx';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function ResultLine({ variant = 'plain', title, children, className, style }) {
  if (children === null || children === undefined || children === '' || children === false) return null;
  if (variant === 'advice') {
    return (
      <div className="sc-advice">
        <Heading kind="block">{title}</Heading>
        <Body>{children}</Body>
      </div>
    );
  }
  return <p className="sc-result">{children}</p>;
}
