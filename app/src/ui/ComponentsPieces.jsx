// The page-pieces board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's page-pieces.html: its stills in the board's order and rows (inert, so
// they are not Tab stops, D-15), then the component once live. The words are the board's (D-16). Only
// library components and plain elements here, and no store, domain, data or catalog module (T-13-07):
// the scan reads this file as a new one and fails a raw control or heading.
import { useRef } from 'react';
import { Body } from './library/Body.jsx';
import { Button } from './library/Button.jsx';
import { Heading, Section } from './library/Heading.jsx';

const BOARD = 'page-pieces';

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

function HeadingSection() {
  const liveRef = useRef(null);
  const section = 'Heading';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still section={section} index={0} tag="Page title · 34/800 · the Title role">
          <Heading kind="page">This device</Heading>
        </Still>
        <Still section={section} index={1} tag="Lead · 28/700 · the Lead name role">
          <Heading kind="lead">3 changes waiting</Heading>
        </Still>
        <Still section={section} index={2} tag="Section heading · 18/600 · the Identity role">
          <Heading kind="section">To look at</Heading>
        </Still>
        <Still section={section} index={3} tag="Block heading · 14/600 · the Group cue role">
          <Heading kind="block">Keep this device&apos;s copy?</Heading>
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={4} tag="Focused · when the app moves focus to it">
          <Heading kind="section" data-state="focus">To look at</Heading>
        </Still>
        <Still section={section} index={5} tag="Focused · Lead">
          <Heading kind="lead" data-state="focus">Up to date</Heading>
        </Still>
        <Still section={section} index={6} tag="Focused · Page title, on arrival">
          <Heading kind="page" data-state="focus">This device</Heading>
        </Still>
        <Still section={section} index={7} tag="A section heading over its items">
          <div className="cp-w420">
            <Heading kind="section">Sign-in</Heading>
            <div className="cp-gap">
              <Body>Signed in as name@example.com</Body>
            </div>
            <Section title="This device">
              <div className="cp-gap">
                <Body>Browser will keep this copy.</Body>
              </div>
            </Section>
          </div>
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live, a section heading the app moves focus to">
          <Heading kind="section" ref={liveRef} data-live="heading-section">To look at</Heading>
        </Live>
        <Live>
          <Button variant="outline" data-live="heading-mover" onClick={() => liveRef.current?.focus()}>
            Move focus to the heading
          </Button>
        </Live>
      </div>
    </section>
  );
}

export function ComponentsPieces() {
  return (
    <section className="cp-board" data-board={BOARD}>
      <Heading kind="section">Page pieces</Heading>
      <HeadingSection />
    </section>
  );
}
