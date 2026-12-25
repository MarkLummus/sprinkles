// The page-pieces board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's page-pieces.html: its stills in the board's order and rows (inert, so
// they are not Tab stops, D-15), then the component once live. The words are the board's (D-16). Only
// library components and plain elements here, and no store, domain, data or catalog module (T-13-07):
// the scan reads this file as a new one and fails a raw control or heading.
import { Fragment, useEffect, useRef, useState } from 'react';
import { PageNotice } from './PageNotice.jsx';
import { useAnnouncer } from './useAnnouncer.js';
import { AskNotice } from './library/AskNotice.jsx';
import { Body } from './library/Body.jsx';
import { Button } from './library/Button.jsx';
import { EntryList, EntryRow } from './library/EntryRow.jsx';
import { Heading, Section } from './library/Heading.jsx';
import { InPlaceChoice } from './library/InPlaceChoice.jsx';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { ResultLine } from './library/ResultLine.jsx';
import { StateBlock } from './library/StateBlock.jsx';
import { StatePanel } from './library/StatePanel.jsx';
import { Steps, Step } from './library/Steps.jsx';
import { TextLink } from './library/TextLink.jsx';

const BOARD = 'page-pieces';

function Still({ board = BOARD, section, index, tag, cell = '', stage = '', children }) {
  return (
    <div className={`cp-cell ${cell}`.trim()}>
      <span className="cp-tag">{tag}</span>
      <div className={`cp-stage ${stage}`.trim()} inert data-board-cell={`${board}/${section}/${index}`}>
        {children}
      </div>
    </div>
  );
}

function Live({ tag = 'Live', cell = '', stage = '', children }) {
  return (
    <div className={`cp-cell ${cell}`.trim()}>
      <span className="cp-tag">{tag}</span>
      <div className={`cp-stage ${stage}`.trim()}>{children}</div>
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
        <Still board="TR_Draft" section={section} index={0} tag="With entries · a kept draft that no longer fits">
          <StateBlock
            mark="attention"
            lead="Next version draft no longer fits"
            detail="It can’t be opened on this version any more. Your words stay here until you discard them."
            entries={[
              { label: 'Why', text: 'Too sweet after a week.' },
              { label: 'Sucrose', text: '30 g' },
              { label: 'Dextrose', text: '88 g' },
            ]}
            action={<Button variant="outline">Discard</Button>}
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
// it and returns focus to Sign out, and Escape closes it the same way. A11: nothing is signed out here.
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
        <InPlaceChoice question={QUESTION} warnings={[UNSENT, NO_CONNECTION]} onCancel={close}>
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

// The panel's actions are sample words; its links lead to /components (A11).
const POLICY = 'Privacy and network policy';

// The page-pieces board's four variants of the State panel, and decision 46's fifth (PageNotFoundStill
// below), each in a framed stage at the page column's width (the board sets an inline 600; the width the
// panel decides is a declared skip in the spec).
const PANELS = [
  {
    tag: 'Working, with a count in words',
    title: 'Getting your copy',
    body: 'Recipes, versions and batches are being copied to this device.',
    count: '120 of 340',
    actions: <TextLink to={TO}>{POLICY}</TextLink>,
  },
  {
    tag: 'Done',
    title: 'Ready',
    body: 'Your copy is on this device. Sprinkles now works without a connection.',
    actions: <Button>Start</Button>,
  },
  {
    tag: 'Stopped',
    title: "Couldn't finish",
    body: 'Nothing was changed on this device.',
    actions: (
      <>
        <Button>Try again</Button>
        <TextLink to={TO}>{POLICY}</TextLink>
      </>
    ),
  },
  {
    tag: 'Signed out',
    title: 'Signed out',
    body: 'A copy is kept on this device. Sign in to open it.',
    actions: <Button>Sign in</Button>,
  },
];

function PanelStill({ section, index }) {
  const { tag, title, body, count, actions } = PANELS[index];
  return (
    <Still section={section} index={index} tag={tag} stage="cp-stage--frame">
      <div className="cp-w640">
        <StatePanel title={title} body={body} count={count} actions={actions} />
      </div>
    </Still>
  );
}

// Sketch 018's round-4 board for decision 46, the State panel's fifth variant (no page at this address). Its
// cells 1 to 3 stand with the other four on the State panel section. Board cell 0 ("No page · on arrival, the
// title has focus") is not drawn: a still in an inert stage cannot hold focus, and StatePanel takes no prop
// that would force the look (decision 46: no new prop). The focused Page title is the Heading section's
// cell 6, and the built page is held to sketch 021's nf1, whose title is focused. This board stands each
// panel in the app's own frame, at the app's body size (the page's font-size: initial is for the other
// boards), so the wrapper takes that size from its token, as .cp-read-720 does.
const ROUND_4_NO_PAGE = 'round-4-no-page-panel';
const NO_PAGE_SECTION = '46 · State panel, a fifth variant: no page at this address · proposed';
const APP_BODY_SIZE = { fontSize: 'var(--sheet-size-table-body)' };
function PageNotFoundStill({ index, tag, state }) {
  return (
    <Still board={ROUND_4_NO_PAGE} section={NO_PAGE_SECTION} index={index} tag={tag} stage="cp-stage--frame">
      <div className="cp-w640" style={APP_BODY_SIZE}>
        <StatePanel
          title="Page not found"
          body="Sprinkles has no page at this address."
          actions={
            <TextLink to={TO} data-state={state}>
              Home
            </TextLink>
          }
        />
      </div>
    </Still>
  );
}

// Live: the Stopped panel, whose Try again and policy link are real controls. Try again sits on /components
// and does nothing (A11).
function LivePanel() {
  const { title, body, actions } = PANELS[2];
  return (
    <div className="cp-w640" data-live="panel-live">
      <StatePanel title={title} body={body} actions={actions} />
    </div>
  );
}

function StatePanelSection() {
  const section = 'State panel';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <PanelStill section={section} index={0} />
        <PanelStill section={section} index={1} />
      </div>
      <div className="cp-row">
        <PanelStill section={section} index={2} />
        <PanelStill section={section} index={3} />
      </div>
      <div className="cp-row">
        <PageNotFoundStill index={1} tag="No page · at rest" />
        <PageNotFoundStill index={2} tag="The link · pressed" state="pressed" />
        <PageNotFoundStill index={3} tag="The link · focus" state="focus" />
      </div>
      <div className="cp-row">
        <Live tag="Live, the Stopped panel" stage="cp-stage--frame">
          <LivePanel />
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

const NOTICES = [
  { tag: 'Timed · five seconds · as built', message: 'Batch saved.' },
  { tag: 'Timed · a v2.1 line', message: 'Updated from another device.' },
  { tag: 'Staying · until the form closes · the longest v2.1 line', message: 'Changed on another device. Your changes are safe. You will see it after you save or cancel.' },
];

// The notice is the built PageNotice, used as it is: its card is fixed to the window's foot, so a still
// draws it in a wrapper that makes it static, as the board's own stage does (A10).
function PageNoticeSection({ announce }) {
  const section = 'Page notice · as built';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        {NOTICES.map(({ tag, message }, index) => (
          <Still key={message} section={section} index={index} tag={tag}>
            <div className="cp-notice-still">
              <PageNotice message={message} />
            </div>
          </Still>
        ))}
      </div>
      <div className="cp-row">
        <Live tag="Live, press Show the notice: the card appears at the window's foot and goes after five seconds">
          <Button variant="outline" data-live="notice-live" onClick={() => announce('Batch saved.')}>
            Show the notice
          </Button>
        </Live>
      </div>
    </section>
  );
}

const ASK_WORDS = 'Sprinkles is being used in another window. What is typed there is kept.';
const ASK_STILLS = [
  { tag: 'Rest' },
  { tag: 'Focus on Use it here', use: { 'data-state': 'focus' } },
  { tag: 'Use it here pressed, and held while the other window writes its draft', use: { busy: true } },
];

// The notice with buttons (Phase 17.1, board TR_Controls part 4). Its card stands at the foot of what holds
// it, so each still holds it in a box of the window's width and the card's height (.cp-ask-still).
function AskNoticeSection() {
  const section = 'Page notice · with buttons';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        {ASK_STILLS.map(({ tag, use }, index) => (
          <Still key={tag} section={section} index={index} tag={tag} cell="cp-cell--bleed" stage="cp-stage--bleed">
            <div className="cp-ask-still">
              <AskNotice words={ASK_WORDS}>
                <Button variant="word">Cancel</Button>
                <Button {...use}>Use it here</Button>
              </AskNotice>
            </div>
          </Still>
        ))}
      </div>
    </section>
  );
}

// The Reading layout's grey bars stand for the policy's wording, which round 2 writes (A8). Each width is
// its own class; the page draws them, the library does not.
const POLICY_SECTIONS = [
  { title: 'What is sent', bars: [100, 100, 35] },
  { title: 'Where it is kept', bars: [100, 100, 100, 48] },
  { title: 'Who can read it', bars: [100, 100, 61] },
  { title: 'What stays on this device', bars: [100, 100, 100, 74] },
  { title: 'When Sprinkles connects', bars: [100, 100, 35] },
  { title: 'What Sprinkles never does', bars: [100, 100, 100, 48] },
  { title: 'How to remove everything', bars: [100, 100, 61] },
  { title: 'Lost device', bars: [100, 100, 100, 74] },
  { title: 'Changes to this policy', bars: [100, 100, 35] },
];

function Bars({ widths }) {
  return (
    <div className="cp-bars">
      {widths.map((width, index) => (
        <i key={index} className={`cp-bar cp-bar--${width}`} />
      ))}
    </div>
  );
}

function PolicyReading() {
  return (
    <ReadingLayout
      back={
        <TextLink variant="back" to={TO}>
          This device
        </TextLink>
      }
      title="Privacy and network policy"
      date="Changed 29 Nov 2026"
    >
      <Bars widths={[100, 60]} />
      {POLICY_SECTIONS.map(({ title, bars }) => (
        <Fragment key={title}>
          <Heading kind="section">{title}</Heading>
          <Bars widths={bars} />
        </Fragment>
      ))}
    </ReadingLayout>
  );
}

function ReadingLayoutSection() {
  const section = 'Reading layout';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still section={section} index={0} tag="The policy page's main area, under the bar" cell="cp-cell--bleed" stage="cp-stage--bleed">
          <PolicyReading />
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live, the Back link is a Tab stop" cell="cp-cell--bleed" stage="cp-stage--bleed">
          <div data-live="reading-live">
            <PolicyReading />
          </div>
        </Live>
      </div>
    </section>
  );
}

// Sketch 018's "Reading layout · amendment" section (decisions 38 to 40, approved by Mark 2026-11-30): the
// panels a page can draw, each held to its board cell. The "before" panels and the cells that need a bare
// column are not drawn; the spec gives each its reason. Each tag is the board tag's first text node.
function ReadingAmendmentSection() {
  const section = 'Reading layout · amendment, approved by Mark 2026-11-30';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still section={section} index={2} tag="Steps, each led by its name">
          <div className="cp-w640">
            <Steps>
              <Step lead="End the sign-in.">
                In Cloudflare Zero Trust, go to Team &amp; Resources, then Users. Select your email and, from the Action menu, revoke its
                session. Every device is signed out at once.
              </Step>
              <Step lead="Delete the central copy.">
                In Cloudflare, go to the D1 SQL database page and select the Sprinkles database. Select Settings, then Delete, and type
                the database&apos;s name to confirm.
              </Step>
              <Step lead="Clear each device.">
                On the iPad and iPhone, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkl.es.
              </Step>
            </Steps>
          </div>
        </Still>
        <Still section={section} index={3} tag="Steps without a lead">
          <div className="cp-w640">
            <Steps>
              <Step>Open Settings, then Apps, then Safari.</Step>
              <Step>Select Advanced, then Website Data.</Step>
              <Step>Remove sprinkl.es.</Step>
            </Steps>
          </div>
        </Still>
      </div>
      <div className="cp-row">
        <Still section={section} index={8} tag="At rest">
          <ReadingLayout title="Privacy and network policy" date="Changed 30 Nov 2026" />
        </Still>
      </div>
    </section>
  );
}

// Sketch 018's round-4 amendment, decision 44 (Phase 16): a Reading layout given no date. Held to the board's
// Proposed cell (cell 1); the "As built, with an empty date line" cell (0) is for comparison only and is not
// drawn. The board stands the layout in a 720 wide block, as .cp-read-720 does.
const ROUND_4 = 'round-4-amendment';
function UndatedReadingSection() {
  const section = '44 · A Reading layout with no date · proposed';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Still board={ROUND_4} section={section} index={1} tag="Proposed" stage="cp-stage--frame">
          <div className="cp-read-720">
            <ReadingLayout title="This device">
              <StateBlock mark="up-to-date" lead="Up to date" detail="Last sent 14:02." action={<Button variant="outline">Send now</Button>} />
            </ReadingLayout>
          </div>
        </Still>
      </div>
    </section>
  );
}

// The Announcer has no look, so nothing is drawn. The live cell speaks: the button writes the form channel
// through the existing useAnnouncer, and the region the page draws beside it is what a screen reader hears.
function AnnouncerSection() {
  const section = 'Announcer';
  const { formStatus, announce } = useAnnouncer();
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        <Live tag="Live, press Say a change: the words are heard, not seen, and clear after five seconds">
          <Button variant="outline" data-live="announcer-live" onClick={() => announce('3 changes waiting', { selfClear: true })}>
            Say a change
          </Button>
          <p className="visually-hidden" role="status" aria-live="polite">
            {formStatus}
          </p>
        </Live>
      </div>
    </section>
  );
}

export function ComponentsPieces({ announce }) {
  return (
    <>
    <section className="cp-board" data-board={BOARD}>
      <Heading kind="section">Page pieces</Heading>
      <HeadingSection />
      <StateBlockSection />
      <InPlaceChoiceSection />
      <EntryRowSection />
      <StatePanelSection />
      <ResultLineSection />
      <PageNoticeSection announce={announce} />
      <AskNoticeSection />
      <ReadingLayoutSection />
      <ReadingAmendmentSection />
      <AnnouncerSection />
    </section>
    <section className="cp-board" data-board={ROUND_4}>
      <Heading kind="section">Round 4 amendment</Heading>
      <UndatedReadingSection />
    </section>
    </>
  );
}
