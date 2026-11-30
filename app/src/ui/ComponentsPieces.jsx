// The page-pieces board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's page-pieces.html: its stills in the board's order and rows (inert, so
// they are not Tab stops, D-15), then the component once live. The words are the board's (D-16). Only
// library components and plain elements here, and no store, domain, data or catalog module (T-13-07):
// the scan reads this file as a new one and fails a raw control or heading.
import { useEffect, useRef, useState } from 'react';
import { Body } from './library/Body.jsx';
import { Button } from './library/Button.jsx';
import { EntryList, EntryRow } from './library/EntryRow.jsx';
import { Heading, Section } from './library/Heading.jsx';
import { InPlaceChoice } from './library/InPlaceChoice.jsx';
import { ResultLine } from './library/ResultLine.jsx';
import { StateBlock } from './library/StateBlock.jsx';
import { TextLink } from './library/TextLink.jsx';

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

// The board's State block cells hold the same words in the same order; the live block is cell 0 until Send
// now is pressed, then cell 5's answer: the offline mark and words, a Result line, and focus on its Lead.
function LiveStateBlock() {
  const leadRef = useRef(null);
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    if (answered) leadRef.current?.focus();
  }, [answered]);
  return (
    <div data-live="state-live">
      <StateBlock
        mark={answered ? 'offline' : 'up-to-date'}
        lead={answered ? 'Offline' : 'Up to date'}
        leadRef={leadRef}
        detail={answered ? 'Changes are kept on this device and send when the connection returns.' : 'Last sent 14:02.'}
        result={answered ? 'No connection. Changes stay on this device.' : undefined}
        action={
          <Button variant="outline" onClick={() => setAnswered(true)}>
            Send now
          </Button>
        }
      />
    </div>
  );
}

function StateBlockSection() {
  const section = 'State block';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still section={section} index={0} tag="With button · Up to date">
          <StateBlock mark="up-to-date" lead="Up to date" detail="Last sent 14:02." action={<Button variant="outline">Send now</Button>} />
        </Still>
        <Still section={section} index={1} tag="With button · changes waiting">
          <StateBlock mark="waiting" lead="3 changes waiting" detail="Saved on this device, not yet sent." action={<Button>Send now</Button>} />
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={2} tag="Needs attention · the longest detail">
          <StateBlock
            mark="attention"
            lead="Sign in again"
            detail="Your sign-in ran out. Your changes are safe on this device and will send once you sign in."
            action={<Button>Sign in again</Button>}
          />
        </Still>
        <Still section={section} index={3} tag="Needs attention · the longest lead">
          <StateBlock
            mark="attention"
            lead="Couldn't send 3 changes"
            detail="Sprinkles will try again. Your changes are safe on this device."
            action={<Button>Send now</Button>}
          />
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={4} tag="Busy">
          <StateBlock
            mark="sending"
            lead="Sending"
            detail="Sending 3 changes."
            action={
              <Button variant="outline" busy>
                Sending
              </Button>
            }
          />
        </Still>
        <Still section={section} index={5} tag="After a press: the Lead has focus, the Result line answers">
          <StateBlock
            mark="offline"
            lead="Offline"
            leadState="focus"
            detail="Changes are kept on this device and send when the connection returns."
            result="No connection. Changes stay on this device."
            action={<Button variant="outline">Send now</Button>}
          />
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={6} tag="Without button">
          <StateBlock mark="up-to-date" lead="Up to date" detail="Last sent 12 Nov, 14:02." />
        </Still>
        <Still section={section} index={7} tag="Update needed">
          <StateBlock
            mark="attention"
            lead="Update needed"
            detail="This device has an older Sprinkles. Changes will send after you update. You can still read and export."
            action={<Button>Update now</Button>}
          />
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live, press Send now: the Result line answers and the Lead takes focus">
          <LiveStateBlock />
        </Live>
      </div>
    </section>
  );
}

const SIGNED_IN = 'Signed in as name@example.com';
const QUESTION = "Keep this device's copy?";
const UNSENT = { mark: 'attention', text: '3 changes have not been sent. They stay on this device only.' };
const NO_CONNECTION = { mark: 'offline', text: 'No connection. This device signs out fully when it next connects.' };

// The board's context of every In-place choice cell: the result line, then the Sign out button that asked.
function SignOutAsker({ children }) {
  return (
    <div className="cp-w640">
      <div className="cp-above">
        <ResultLine>{SIGNED_IN}</ResultLine>
      </div>
      <Button variant="outline">Sign out</Button>
      {children}
    </div>
  );
}

// Live: Sign out opens the choice under it and the question takes focus; each of its three Buttons closes
// it and returns focus to Sign out. A11: nothing is signed out here.
function LiveChoice() {
  const [open, setOpen] = useState(false);
  const signOutRef = useRef(null);
  const close = () => {
    setOpen(false);
    signOutRef.current?.focus();
  };
  return (
    <div className="cp-w640" data-live="choice-live">
      <div className="cp-above">
        <ResultLine>{SIGNED_IN}</ResultLine>
      </div>
      <Button variant="outline" ref={signOutRef} onClick={() => setOpen(true)}>
        Sign out
      </Button>
      {open ? (
        <InPlaceChoice question={QUESTION} warnings={[UNSENT, NO_CONNECTION]}>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={close}>Sign out and keep copy</Button>
          <Button variant="outline" onClick={close}>
            Remove copy and 3 unsent changes
          </Button>
        </InPlaceChoice>
      ) : null}
    </div>
  );
}

function InPlaceChoiceSection() {
  const section = 'In-place choice';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still section={section} index={0} tag="Closed">
          <div className="cp-w640">
            <div className="cp-above">
              <ResultLine>{SIGNED_IN}</ResultLine>
            </div>
            <Button variant="outline">Sign out</Button>
          </div>
        </Still>
        <Still section={section} index={1} tag="Open, without warning line">
          <SignOutAsker>
            <InPlaceChoice question={QUESTION} questionState="focus">
              <Button variant="outline">Cancel</Button>
              <Button>Sign out and keep copy</Button>
              <Button variant="outline">Sign out and remove copy</Button>
            </InPlaceChoice>
          </SignOutAsker>
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={2} tag="Open, with warning line">
          <SignOutAsker>
            <InPlaceChoice question={QUESTION} questionState="focus" warnings={[UNSENT]}>
              <Button variant="outline">Cancel</Button>
              <Button>Sign out and keep copy</Button>
              <Button variant="outline">Remove copy and 3 unsent changes</Button>
            </InPlaceChoice>
          </SignOutAsker>
        </Still>
        <Still section={section} index={3} tag="Open, with two lines">
          <SignOutAsker>
            <InPlaceChoice question={QUESTION} questionState="focus" warnings={[UNSENT, NO_CONNECTION]}>
              <Button variant="outline">Cancel</Button>
              <Button>Sign out and keep copy</Button>
              <Button variant="outline">Remove copy and 3 unsent changes</Button>
            </InPlaceChoice>
          </SignOutAsker>
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live, press Sign out: the choice opens and its question takes focus; Cancel returns focus here">
          <LiveChoice />
        </Live>
      </div>
    </section>
  );
}

const ENTRIES = [
  { id: 'a', what: 'Batch 12 Nov, Pineapple', happened: 'Changed on two devices. Last change was kept. Other copy is saved.', open: 'Open batch' },
  { id: 'b', what: 'Pineapple, version 2', happened: 'Edit arrived late. Version 2 has a batch, so it stays as it was. Edit is saved as copy.', open: 'Open version' },
  { id: 'c', what: 'Batch 9 Nov, Mexican Chocolate', happened: 'Could not be sent. Everything else went. It is still on this device.', open: 'Open batch' },
  { id: 'd', what: 'Batch 2 Nov, Olive Oil Ice Cream, circulator', happened: 'Changed on two devices. Last change was kept. Other copy is saved.', open: 'Open batch' },
  { id: 'e', what: 'Coconut, version 2', happened: 'Edit arrived late. Version 2 has a batch, so it stays as it was. Edit is saved as copy.', open: 'Open version' },
];

// Every link on /components leads to /components itself (A11).
const TO = '/components';

function EntryRows({ rows, focusId, clear = false }) {
  return (
    <EntryList>
      {rows.map((row) => (
        <EntryRow
          key={row.id}
          what={row.what}
          happened={row.happened}
          actions={
            <>
              <TextLink to={TO} data-state={row.id === focusId ? 'focus' : undefined}>
                {row.open}
              </TextLink>
              {clear ? <Button variant="word">Clear</Button> : null}
            </>
          }
        />
      ))}
    </EntryList>
  );
}

// Live: Clear removes its row (it puts a notice away and deletes nothing; here it removes a sample row) and
// moves focus to the next row's link, the previous row's when it was the last, and the section's block
// heading when no row is left.
function LiveEntries({ headingRef }) {
  const [rows, setRows] = useState(ENTRIES);
  const links = useRef({});
  const next = useRef(null);
  useEffect(() => {
    if (next.current === null) return;
    const target = next.current === 'heading' ? headingRef.current : links.current[next.current];
    next.current = null;
    target?.focus();
  }, [rows, headingRef]);
  const clear = (id) => {
    const at = rows.findIndex((row) => row.id === id);
    const after = rows[at + 1] ?? rows[at - 1];
    next.current = after ? after.id : 'heading';
    setRows(rows.filter((row) => row.id !== id));
  };
  return (
    <div data-live="entries-live">
      <EntryList>
        {rows.map((row) => (
          <EntryRow
            key={row.id}
            what={row.what}
            happened={row.happened}
            actions={
              <>
                <TextLink
                  to={TO}
                  ref={(element) => {
                    if (element) links.current[row.id] = element;
                    else delete links.current[row.id];
                  }}
                >
                  {row.open}
                </TextLink>
                <Button variant="word" onClick={() => clear(row.id)}>
                  Clear
                </Button>
              </>
            }
          />
        ))}
      </EntryList>
    </div>
  );
}

function EntryRowSection() {
  const section = 'Entry row';
  const headingRef = useRef(null);
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block" ref={headingRef}>
        {section}
      </Heading>
      <p className="cp-sub">Five entries</p>
      <div className="cp-row">
        <Still section={section} index={0} tag="With action · five entries">
          <EntryRows rows={ENTRIES} clear />
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={1} tag="Removed: the second entry was cleared, focus moved to the next">
          <EntryRows rows={ENTRIES.filter((row) => row.id !== 'b')} focusId="c" clear />
        </Still>
        <Still section={section} index={2} tag="Without action">
          <EntryRows rows={ENTRIES.slice(0, 2)} />
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live, press Clear: the row goes and focus moves to the next row's link">
          <LiveEntries headingRef={headingRef} />
        </Live>
      </div>
    </section>
  );
}

function ResultLineSection() {
  const section = 'Result line';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still section={section} index={0} tag="Plain">
          <ResultLine>Sent 14:02</ResultLine>
        </Still>
        <Still section={section} index={1} tag="Plain">
          <ResultLine>Nothing to send. Checked 14:02</ResultLine>
        </Still>
        <Still section={section} index={2} tag="Plain">
          <ResultLine>No connection. Changes stay on this device.</ResultLine>
        </Still>
        <Still section={section} index={3} tag="Plain, a standing fact">
          <ResultLine>Browser may clear this copy if Sprinkles goes unused.</ResultLine>
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={4} tag="Beside its control">
          <span className="cp-beside">
            <Button variant="outline">Send now</Button>
            <ResultLine>Sent 14:02</ResultLine>
          </span>
        </Still>
        <Still section={section} index={5} tag="Advice">
          <ResultLine variant="advice" title="Add Sprinkles to Home Screen">
            Safari can clear a tab&apos;s copy after seven days without use. Home Screen copy is kept. Tap Share, then Add to Home Screen. You will sign in once there.
          </ResultLine>
        </Still>
      </div>
    </section>
  );
}

export function ComponentsPieces() {
  return (
    <section className="cp-board" data-board={BOARD}>
      <Heading kind="section">Page pieces</Heading>
      <HeadingSection />
      <StateBlockSection />
      <InPlaceChoiceSection />
      <EntryRowSection />
      <ResultLineSection />
    </section>
  );
}
