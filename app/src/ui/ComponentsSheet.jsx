// The sheet-looks board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's sheet-looks.html: its stills in the board's order (inert, so they are
// not Tab stops, D-15) on Sheet ground, then the component once live. The words are the board's (D-16).
// Cells 0 and 1 (the "no recipe found" page as built) are not drawn: that page is not swapped (COMP-04).
// Only library components and plain elements here: the scan reads this file as a new one.
import { Heading } from './library/Heading.jsx';
import { TextLink } from './library/TextLink.jsx';

const BOARD = 'sheet-looks';

function Still({ section, index, tag, children }) {
  return (
    <div className="cp-cell">
      <span className="cp-tag">{tag}</span>
      <div className="cp-stage cp-stage--sheet" inert data-board-cell={`${BOARD}/${section}/${index}`}>
        <p className="cp-sheet-text">{children}</p>
      </div>
    </div>
  );
}

export function ComponentsSheet() {
  const section = 'Link · Sheet look';
  const to = '/components';
  const words = 'Back to the recipe list';
  return (
    <section className="cp-board" data-board={BOARD}>
      <Heading kind="section">Sheet looks</Heading>
      <section className="cp-sec" data-board-sec={section}>
        <Heading kind="block">{section}</Heading>
        <p className="cp-sub">The library&apos;s Link in its Sheet look</p>
        <div className="cp-row">
          <Still section={section} index={2} tag="Rest">
            <TextLink look="sheet" to={to}>{words}</TextLink>
          </Still>
          <Still section={section} index={3} tag="Hover">
            <TextLink look="sheet" to={to} data-state="hover">{words}</TextLink>
          </Still>
          <Still section={section} index={4} tag="Pressed">
            <TextLink look="sheet" to={to} data-state="pressed">{words}</TextLink>
          </Still>
          <Still section={section} index={5} tag="Focus">
            <TextLink look="sheet" to={to} data-state="focus">{words}</TextLink>
          </Still>
          <Still section={section} index={6} tag="Current">
            <TextLink look="sheet" to={to} current>{words}</TextLink>
          </Still>
        </div>
        <div className="cp-row">
          <div className="cp-cell">
            <span className="cp-tag">Live</span>
            <div className="cp-stage cp-stage--sheet">
              <p className="cp-sheet-text">
                <TextLink look="sheet" to={to} data-live="link-sheet">{words}</TextLink>
              </p>
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
