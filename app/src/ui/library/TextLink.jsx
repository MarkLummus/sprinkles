// The library link (Phase 13, COMP-01, A4): a link that goes somewhere, in three variants (standalone,
// inline in a sentence, back with a chevron) and two looks (App by default, Sheet). It is named TextLink,
// not Link, so tabindex-scan's rule for react-router's <Link> stays as it is. The Word, a Button that does
// something here, is drawn the same as the standalone link (Button.jsx, variant "word").
//
// The look is a prop on the element only (D-07): data-look="app" or "sheet". A caller chooses a
// destination, a variant, a look and words, never a class or a style, so no page can restyle it; an
// unknown variant or look is a caller bug and throws.
//
// A link is a react-router Link, so a click moves inside the app without a reload. tabIndex={0} is literal
// and sits after the prop spread so no caller can drop the link out of the Tab order: WebKit without
// Safari's tab-to-highlight preference (every browser on the iPad) Tabs only into controls that carry an
// explicit tabindex. Why: .planning/notes/2026-10-01-engineering-notes.md. React 19 passes ref as an
// ordinary prop, so it goes straight to the element.
//
// The page you are on is not a link: current renders a span with aria-current="page" and no tab stop,
// as UprightRail.jsx draws the row in view (CONTRACT section 3).
import { Link as RouterLink } from 'react-router';
import './base.css';
import './TextLink.css';

const VARIANT_CLASS = {
  standalone: '',
  inline: ' sc-link--inline',
  back: ' sc-link--back',
};
const LOOKS = ['app', 'sheet'];

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function TextLink({ ref, to, variant = 'standalone', look = 'app', current = false, children, className, style, ...rest }) {
  if (!(variant in VARIANT_CLASS)) throw new Error(`TextLink: unknown variant "${variant}"; use standalone, inline or back`);
  if (!LOOKS.includes(look)) throw new Error(`TextLink: unknown look "${look}"; use app or sheet`);
  const classes = `sc-link${VARIANT_CLASS[variant]}`;
  const content =
    variant === 'back' ? (
      <>
        <svg className="sc-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M14.5 6l-6 6 6 6" />
        </svg>
        <span>{children}</span>
      </>
    ) : (
      children
    );
  if (current) {
    return (
      <span ref={ref} {...rest} aria-current="page" data-look={look} className={classes}>
        {content}
      </span>
    );
  }
  return (
    <RouterLink ref={ref} to={to} {...rest} data-look={look} className={`sc-ring ${classes}`} tabIndex={0}>
      {content}
    </RouterLink>
  );
}
