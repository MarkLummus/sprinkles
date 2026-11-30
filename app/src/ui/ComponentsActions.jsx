// The actions board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's actions-and-places.html: its stills in the board's order and rows
// (inert, so they are not Tab stops, D-15), then the component once live. The words are the
// board's (D-16). Only library components and plain elements here: the scan reads this file as a
// new one and fails a raw control.
import { Button } from './library/Button.jsx';

const BOARD = 'actions-and-places';

function Still({ section, index, tag, children }) {
  return (
    <div className="cp-cell">
      <span className="cp-tag">{tag}</span>
      <div className="cp-stage" inert data-board-cell={`${BOARD}/${section}/${index}`}>
        {children}
      </div>
    </div>
  );
}

function Live({ children }) {
  return (
    <div className="cp-cell">
      <span className="cp-tag">Live</span>
      <div className="cp-stage">{children}</div>
    </div>
  );
}

export function ComponentsActions() {
  return (
    <section className="cp-board" data-board={BOARD}>
      <section className="cp-sec" data-board-sec="Button · Filled">
        <div className="cp-row">
          <Still section="Button · Filled" index={0} tag="Rest">
            <Button>Send now</Button>
          </Still>
          <Live>
            <Button data-live="btn-filled">Send now</Button>
          </Live>
        </div>
      </section>
    </section>
  );
}
