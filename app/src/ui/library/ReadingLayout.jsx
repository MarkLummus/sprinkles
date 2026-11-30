// The library Reading layout (Phase 13, COMP-01, A7): a page that is read, not worked. One column at the
// page's own left edge, every line held to the 65-character measure: the caller's Back link, the Page
// title, a date line, then the caller's sections.
//
// The caller passes section Headings (kind="section") and Body text directly as children, never a
// <Section>: `.sc-read .sc-h2` already spaces a section heading 32 above and 6 under, and a Section would
// add its own top margin and a bottom margin that ties with it. Every word is the caller's (D-16); a
// caller chooses words, never a class or a style (D-07).
import './ReadingLayout.css';
import { Heading } from './Heading.jsx';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function ReadingLayout({ back, title, titleRef, date, children, className, style }) {
  return (
    <div className="sc-read">
      {back}
      <Heading kind="page" ref={titleRef}>
        {title}
      </Heading>
      <p className="sc-date">{date}</p>
      {children}
    </div>
  );
}
