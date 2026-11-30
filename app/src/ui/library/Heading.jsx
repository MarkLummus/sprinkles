// The library Heading and Section (Phase 13, COMP-01, D-04, A2). One Heading with a `kind`: page
// (h1.sc-h1, once per page), lead (h2.sc-lead, the State block's sentence), section (h2.sc-h2) and
// block (h3.sc-h3), the board's four roles and elements. The prop is `kind`, not `role`, so `role`
// keeps its ARIA meaning. A caller chooses a kind and words, never a class or a style (D-07), so no
// page can restyle it; an unknown kind is a caller bug and throws.
//
// tabIndex={-1} is literal and sits after the prop spread: a heading takes focus only when the app
// puts it there (on arrival at a page, or after an action) and is never a Tab stop (D-04). React 19
// passes ref as an ordinary prop, so it goes straight to the native element. Section is the board's
// div.sc-section: a section heading over its children.
import './Heading.css';

const KINDS = {
  page: { Tag: 'h1', className: 'sc-h1' },
  lead: { Tag: 'h2', className: 'sc-lead' },
  section: { Tag: 'h2', className: 'sc-h2' },
  block: { Tag: 'h3', className: 'sc-h3' },
};

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function Heading({ ref, kind = 'section', children, className, style, ...rest }) {
  const found = KINDS[kind];
  if (!found) throw new Error(`Heading: unknown kind "${kind}"; use page, lead, section or block`);
  const { Tag } = found;
  return (
    <Tag ref={ref} {...rest} className={found.className} tabIndex={-1}>
      {children}
    </Tag>
  );
}

export function Section({ title, titleRef, children }) {
  return (
    <div className="sc-section">
      <Heading kind="section" ref={titleRef}>
        {title}
      </Heading>
      {children}
    </div>
  );
}
