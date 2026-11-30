// The actions board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's actions-and-places.html: its stills in the board's order and rows
// (inert, so they are not Tab stops, D-15), then the component once live. The words are the
// board's (D-16). Only library components and plain elements here: the scan reads this file as a
// new one and fails a raw control.
import { Button } from './library/Button.jsx';
import { Heading } from './library/Heading.jsx';

const BOARD = 'actions-and-places';
// The board's two no-break spaces between buttons in a row of real words.
const GAP = '  ';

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

function Live({ tag = 'Live', children }) {
  return (
    <div className="cp-cell">
      <span className="cp-tag">{tag}</span>
      <div className="cp-stage">{children}</div>
    </div>
  );
}

// One button in each of the board's five forced states, from the same words.
function StateRow({ section, variant, words }) {
  return (
    <div className="cp-row">
      <Still section={section} index={0} tag="Rest">
        <Button variant={variant}>{words}</Button>
      </Still>
      <Still section={section} index={1} tag="Hover">
        <Button variant={variant} data-state="hover">{words}</Button>
      </Still>
      <Still section={section} index={2} tag="Pressed">
        <Button variant={variant} data-state="pressed">{words}</Button>
      </Still>
      <Still section={section} index={3} tag="Focus">
        <Button variant={variant} data-state="focus">{words}</Button>
      </Still>
      <Still section={section} index={4} tag="Busy">
        <Button variant={variant} busy>{words}</Button>
      </Still>
    </div>
  );
}

// The Word and the Standalone link are one drawing (CONTRACT section 2): the Word is a Button that does
// something here. Cells 0 to 2 (the App's three drawings today) and 10 (a 10px control) are as built and
// not drawn.
function WordSection() {
  const section = 'Button · Word, and Link · Standalone: one drawing';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <p className="cp-sub">The one drawing</p>
      <div className="cp-row">
        <Still section={section} index={3} tag="Rest">
          <Button variant="word">Clear</Button>
        </Still>
        <Still section={section} index={4} tag="Hover">
          <Button variant="word" data-state="hover">Clear</Button>
        </Still>
        <Still section={section} index={5} tag="Pressed">
          <Button variant="word" data-state="pressed">Clear</Button>
        </Still>
        <Still section={section} index={6} tag="Focus">
          <Button variant="word" data-state="focus">Clear</Button>
        </Still>
        <Still section={section} index={7} tag="Hit area">
          <Button variant="word">Clear</Button>
        </Still>
        <Still section={section} index={8} tag="Real words">
          <span className="cp-words">
            <Button variant="word">Clear</Button>
            <Button variant="word" data-state="focus">Correct</Button>
            <Button variant="word">Rename</Button>
            <Button variant="word">Record another</Button>
          </span>
        </Still>
      </div>
      <div className="cp-row">
        <Live>
          <Button variant="word" data-live="word-clear">Clear</Button>
        </Live>
      </div>
    </section>
  );
}

export function ComponentsActions() {
  const filled = 'Button · Filled';
  const outline = 'Button · Outline';
  return (
    <section className="cp-board" data-board={BOARD}>
      <Heading kind="section">Actions and places</Heading>
      <section className="cp-sec" data-board-sec={filled}>
        <Heading kind="block">{filled}</Heading>
        <StateRow section={filled} words="Send now" />
        <div className="cp-row">
          <Still section={filled} index={5} tag="Busy: the label says what is happening">
            <Button busy>Sending</Button>
          </Still>
          <Still section={filled} index={6} tag="Real words">
            <Button>Sign in again</Button>
            {GAP}
            <Button>Update now</Button>
            {GAP}
            <Button>Start</Button>
            {GAP}
            <Button>Sign out and keep copy</Button>
          </Still>
        </div>
        <div className="cp-row">
          <Live>
            <Button data-live="btn-filled">Send now</Button>
          </Live>
          <Live tag="Live busy">
            <Button data-live="btn-filled-busy" busy>Send now</Button>
          </Live>
        </div>
      </section>
      <section className="cp-sec" data-board-sec={outline}>
        <Heading kind="block">{outline}</Heading>
        <StateRow section={outline} variant="outline" words="Send now" />
        <div className="cp-row">
          <Still section={outline} index={5} tag="Busy">
            <Button variant="outline" busy>Sending</Button>
          </Still>
          <Still section={outline} index={6} tag="Real words, Cancel first">
            <Button variant="outline">Cancel</Button>
            {GAP}
            <Button>Sign out and keep copy</Button>
            {GAP}
            <Button variant="outline">Sign out and remove copy</Button>
          </Still>
          <Still section={outline} index={7} tag="Others">
            <Button variant="outline">Sign out</Button>
            {GAP}
            <Button variant="outline">Clear</Button>
            {GAP}
            <Button variant="outline">Try again</Button>
          </Still>
        </div>
        <div className="cp-row">
          <Live>
            <Button variant="outline" data-live="btn-outline">Send now</Button>
          </Live>
          <Live tag="Live busy">
            <Button variant="outline" data-live="btn-outline-busy" busy>Send now</Button>
          </Live>
        </div>
      </section>
      <WordSection />
    </section>
  );
}
