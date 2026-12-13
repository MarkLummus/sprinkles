// The actions board of the component library, drawn on /components (Phase 13). Each section is a
// board section of sketch 018's actions-and-places.html: its stills in the board's order and rows
// (inert, so they are not Tab stops, D-15), then the component once live. The words are the
// board's (D-16). Only library components and plain elements here: the scan reads this file as a
// new one and fails a raw control.
import { useState } from 'react';
import { Button } from './library/Button.jsx';
import { Body } from './library/Body.jsx';
import { Heading } from './library/Heading.jsx';
import { TextLink } from './library/TextLink.jsx';
import { StatusMark } from './library/StatusMark.jsx';
import { BarStatusItem } from './library/BarStatusItem.jsx';
import { BarButton } from './library/BarButton.jsx';
import { BarList } from './library/BarList.jsx';

const BOARD = 'actions-and-places';
// The round-3 amendment's board (sketch 018, Phase 15): the Bar button, decision 41.
const AMENDMENT = 'round-3-amendment';
// The round-4 Bar list board (sketch 018, Phase 16): decision 45.
const BAR_LIST = 'round-4-bar-list';
const BAR_LIST_SECTION = '45 · The Bar list · proposed';
// The board's two no-break spaces between buttons in a row of real words.
const GAP = '  ';

function Still({ section, index, tag, board = BOARD, children }) {
  return (
    <div className="cp-cell">
      <span className="cp-tag">{tag}</span>
      <div className="cp-stage" inert data-board-cell={`${board}/${section}/${index}`}>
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
      <p className="cp-sub">The focus ring on a word or a link</p>
      <div className="cp-row">
        <Still section={section} index={9} tag="Settled · rounded 4px, 4px room each side">
          <span className="cp-words">
            <Button variant="word" data-state="focus">Clear</Button>
            <TextLink to="/components" data-state="focus">Privacy and network policy</TextLink>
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

// The board's Link section: Standalone, Inline, the ring on a link inside a sentence, and Back. Cell 12
// (the one ring, 2px off) is as built, and cells 5 and 18 (Hit area) are the board's notes on the hit
// area; none of the three is drawn. Every link leads to /components itself (A11), so a
// Tab walk never leaves the page. The inline sentences stand in the board's own widths (A6).
function LinkSection() {
  const section = 'Link';
  const to = '/components';
  const policy = 'Privacy and network policy';
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <p className="cp-sub">Standalone</p>
      <div className="cp-row">
        <Still section={section} index={0} tag="Rest">
          <TextLink to={to}>{policy}</TextLink>
        </Still>
        <Still section={section} index={1} tag="Hover">
          <TextLink to={to} data-state="hover">{policy}</TextLink>
        </Still>
        <Still section={section} index={2} tag="Pressed">
          <TextLink to={to} data-state="pressed">{policy}</TextLink>
        </Still>
        <Still section={section} index={3} tag="Focus">
          <TextLink to={to} data-state="focus">{policy}</TextLink>
        </Still>
        <Still section={section} index={4} tag="Current">
          <TextLink to={to} current>{policy}</TextLink>
        </Still>
        <Still section={section} index={6} tag="Real words">
          <span className="cp-words">
            <TextLink to={to}>Open batch</TextLink>
            <TextLink to={to}>Open version</TextLink>
            <TextLink to={to}>Enter Sheet code</TextLink>
          </span>
        </Still>
      </div>
      <p className="cp-sub">Inline</p>
      <div className="cp-row">
        <Still section={section} index={7} tag="Rest">
          <div className="cp-w300">
            <Body>What is sent is listed in the <TextLink variant="inline" to={to}>{policy}</TextLink>.</Body>
          </div>
        </Still>
        <Still section={section} index={8} tag="Hover">
          <div className="cp-w300">
            <Body>What is sent is listed in the <TextLink variant="inline" to={to} data-state="hover">{policy}</TextLink>.</Body>
          </div>
        </Still>
        <Still section={section} index={9} tag="Pressed">
          <div className="cp-w300">
            <Body>What is sent is listed in the <TextLink variant="inline" to={to} data-state="pressed">{policy}</TextLink>.</Body>
          </div>
        </Still>
        <Still section={section} index={10} tag="Focus">
          <div className="cp-w300">
            <Body>What is sent is listed in the <TextLink variant="inline" to={to} data-state="focus">{policy}</TextLink>.</Body>
          </div>
        </Still>
        <Still section={section} index={11} tag="Focus · wrapped over two lines">
          <div className="cp-w250">
            <Body>What is sent is listed in the <TextLink variant="inline" to={to} data-state="focus">{policy}</TextLink>.</Body>
          </div>
        </Still>
      </div>
      <p className="cp-sub">The ring on a link inside a sentence</p>
      <div className="cp-row">
        <Still section={section} index={13} tag="Settled · on the link, 0px off">
          <div className="cp-w420">
            <Body>What is sent is listed in the <TextLink variant="inline" to={to} data-state="focus">{policy}</TextLink>. It is short.</Body>
          </div>
        </Still>
      </div>
      <p className="cp-sub">Back</p>
      <div className="cp-row">
        <Still section={section} index={14} tag="Rest">
          <TextLink variant="back" to={to}>This device</TextLink>
        </Still>
        <Still section={section} index={15} tag="Hover">
          <TextLink variant="back" to={to} data-state="hover">This device</TextLink>
        </Still>
        <Still section={section} index={16} tag="Pressed">
          <TextLink variant="back" to={to} data-state="pressed">This device</TextLink>
        </Still>
        <Still section={section} index={17} tag="Focus">
          <TextLink variant="back" to={to} data-state="focus">This device</TextLink>
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live standalone">
          <TextLink to={to} data-live="link-standalone">{policy}</TextLink>
        </Live>
        <Live tag="Live inline">
          <div className="cp-w300">
            <Body data-live="link-inline">What is sent is listed in the <TextLink variant="inline" to={to}>{policy}</TextLink>.</Body>
          </div>
        </Live>
        <Live tag="Live inline, wrapped over two lines">
          <div className="cp-w250">
            <Body data-live="link-inline-wrapped">What is sent is listed in the <TextLink variant="inline" to={to}>{policy}</TextLink>.</Body>
          </div>
        </Live>
        <Live tag="Live back">
          <TextLink variant="back" to={to} data-live="link-back">This device</TextLink>
        </Live>
      </div>
    </section>
  );
}

// The board's Bar status item section, "with its five Status marks": the marks alone (cells 0 to 4) and
// at the lead line's size (cell 5), the five meanings, the two-phrase lines, and the states. Cells 23 to
// 26 (the item placed in the shell bar at 1366) are not drawn: placement is Phase 17 and the bar does
// not change here. The item is pure (D-17): each is the library item with fixed props, and every word is
// the board's (D-16). Every destination is /components itself (A11).
function StatusSection() {
  const section = 'Bar status item, with its five Status marks';
  const to = '/components';
  const marks = [
    ['Tick', 'up-to-date'],
    ['Open circle', 'waiting'],
    ['Arrow up', 'sending'],
    ['Circle with slash', 'offline'],
    ['Exclamation mark', 'attention'],
  ];
  const item = (state, words, props) => (
    <BarStatusItem to={to} state={state} {...props}>
      {words}
    </BarStatusItem>
  );
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <p className="cp-sub">Status mark · five shapes</p>
      <div className="cp-row">
        {marks.map(([tag, kind], index) => (
          <Still key={kind} section={section} index={index} tag={tag}>
            <StatusMark kind={kind} />
          </Still>
        ))}
        <Still section={section} index={5} tag="In the State block, beside the lead line">
          <span className="cp-marks">
            {marks.map(([, kind]) => (
              <StatusMark key={kind} kind={kind} lead />
            ))}
          </span>
        </Still>
      </div>
      <p className="cp-sub">The five meanings</p>
      <div className="cp-row">
        <Still section={section} index={6} tag="Up to date">
          {item('up-to-date', 'Up to date')}
        </Still>
        <Still section={section} index={7} tag="Changes waiting">
          {item('waiting', '3 changes waiting')}
        </Still>
        <Still section={section} index={8} tag="Sending">
          {item('sending', 'Sending')}
        </Still>
        <Still section={section} index={9} tag="Offline">
          {item('offline', 'Offline')}
        </Still>
        <Still section={section} index={10} tag="Needs attention">
          {item('attention', 'Sign in again')}
        </Still>
      </div>
      <p className="cp-sub">Two phrases</p>
      <div className="cp-row">
        <Still section={section} index={11} tag="State and waiting count">
          {item('offline', 'Offline · 3 waiting')}
        </Still>
        <Still section={section} index={12} tag="State and update">
          {item('up-to-date', 'Up to date · Update ready')}
        </Still>
        <Still section={section} index={13} tag="Attention and count">
          {item('attention', 'Sign in again · 3 waiting')}
        </Still>
        <Still section={section} index={14} tag="The longest">
          {item('attention', '3 things to look at · 12 waiting')}
        </Still>
      </div>
      <p className="cp-sub">States</p>
      <div className="cp-row">
        <Still section={section} index={15} tag="Rest">
          {item('waiting', '3 changes waiting')}
        </Still>
        <Still section={section} index={16} tag="Hover">
          {item('waiting', '3 changes waiting', { 'data-state': 'hover' })}
        </Still>
        <Still section={section} index={17} tag="Pressed">
          {item('waiting', '3 changes waiting', { 'data-state': 'pressed' })}
        </Still>
        <Still section={section} index={18} tag="Focus">
          {item('waiting', '3 changes waiting', { 'data-state': 'focus' })}
        </Still>
        <Still section={section} index={19} tag="Current">
          {item('waiting', '3 changes waiting', { current: true })}
        </Still>
        <Still section={section} index={20} tag="Attention">
          {item('attention', 'Update needed')}
        </Still>
        <Still section={section} index={21} tag="Attention, focus">
          {item('attention', 'Update needed', { 'data-state': 'focus' })}
        </Still>
        <Still section={section} index={22} tag="Attention, current">
          {item('attention', "Couldn't send", { current: true })}
        </Still>
      </div>
      <div className="cp-row">
        <Live tag="Live waiting">
          <BarStatusItem data-live="status-waiting" to={to} state="waiting">
            3 changes waiting
          </BarStatusItem>
        </Live>
        <Live tag="Live attention">
          <BarStatusItem data-live="status-attention" to={to} state="attention">
            Update needed
          </BarStatusItem>
        </Live>
        <Live tag="Live current">
          <BarStatusItem data-live="status-current" to={to} state="waiting" current>
            3 changes waiting
          </BarStatusItem>
        </Live>
        <Live tag="Live, with a name and a second phrase (hidden from 983 down, kept in its name)">
          <BarStatusItem data-live="status-second" to={to} state="attention" name="This device" second="3 waiting">
            Update needed
          </BarStatusItem>
        </Live>
      </div>
    </section>
  );
}

// The round-3 amendment's Bar button section (sketch 018 decision 41): the board's cells 0 to 4, each state
// forced through data-state as every specimen is. Cell 5 (the icon drawn at 40px for reading) and cell 6
// (the bar's right end, held by the built bar's own conformance) are not drawn. The words are the board's.
// The board stands each button in a plain block inside its flex stage, so the button keeps its own
// inline-flex display; a plain div does the same here.
function BarButtonSection() {
  const section = '41 · Bar button · proposed';
  const still = (index, tag, props, words = 'Update') => (
    <Still board={AMENDMENT} section={section} index={index} tag={tag}>
      <div>
        <BarButton icon="update" {...props}>{words}</BarButton>
      </div>
    </Still>
  );
  return (
    <section className="cp-sec" data-board-sec={section}>
      <Heading kind="block">{section}</Heading>
      <div className="cp-row">
        {still(0, 'Rest')}
        {still(1, 'Hover · fine pointer only', { 'data-state': 'hover' })}
        {still(2, 'Pressed', { 'data-state': 'pressed' })}
        {still(3, 'Focus', { 'data-state': 'focus' })}
        {still(4, 'Busy', { busy: true }, 'Updating')}
      </div>
      <div className="cp-row">
        <Live>
          <div>
            <BarButton icon="update" data-live="barbtn">Update</BarButton>
          </div>
        </Live>
        <Live tag="Live busy">
          <div>
            <BarButton icon="update" data-live="barbtn-busy" busy>Updating</BarButton>
          </div>
        </Live>
      </div>
    </section>
  );
}

// The Bar list's rows as the board draws them. Every Search row leads to /components, as the file's other
// specimens do (/components holds no link that leaves the page, ComponentsPage.test.jsx); the board's
// href="/search" is not compared by the runner. A row's `state` forces its look, as data-state does on a
// button.
const barRows = (rowStates = {}) => [
  { icon: 'search', words: 'Search', to: '/components', ...rowStates.search },
  { icon: 'import', words: 'Import', ...rowStates.import },
  { icon: 'export', words: 'Export', ...rowStates.export },
];

// One Bar list on /components: the cell's rows and Tools button forced into a look, held open or closed by
// the caller. A still never opens (the stage is inert), so its onOpenChange does nothing. The wrapper
// reserves the room the list takes under Tools, which the board's stage holds as height.
function BarListStill({ index, tag, open = false, tools, rows }) {
  return (
    <Still board={BAR_LIST} section={BAR_LIST_SECTION} index={index} tag={tag}>
      <div className={open ? 'cp-bar-list cp-bar-open' : 'cp-bar-list'}>
        <BarList icon="tools" label="Tools" open={open} onOpenChange={() => {}} rows={barRows(rows)} {...tools} />
      </div>
    </Still>
  );
}

// The live Bar list holds its own open state, as a page that uses it does. The runner drives only Tools
// through rest, hover, pressed and focus; it never clicks, so the open list is held by the stills.
function BarListLive() {
  const [open, setOpen] = useState(false);
  return (
    <div className="cp-bar-list cp-bar-open" data-live="barlist">
      <BarList icon="tools" label="Tools" open={open} onOpenChange={setOpen} rows={barRows()} />
    </div>
  );
}

// The round-4 Bar list section (sketch 018 decision 45): the board's ten stills in its order, then the
// piece once live. The other sections of the board (the steps, the Tab path, the screen reader, the CSS and
// what was measured) are text and are held by BarList.test.jsx.
function BarListSection() {
  return (
    <section className="cp-sec" data-board-sec={BAR_LIST_SECTION}>
      <Heading kind="block">{BAR_LIST_SECTION}</Heading>
      <div className="cp-row">
        <BarListStill index={0} tag="Rest" />
        <BarListStill index={1} tag="Hover · fine pointer only, subtle surface" tools={{ 'data-state': 'hover' }} />
        <BarListStill index={2} tag="Pressed · the pressed surface" tools={{ 'data-state': 'pressed' }} />
        <BarListStill index={3} tag="Focus · ink ring, 10px corner" tools={{ 'data-state': 'focus' }} />
      </div>
      <div className="cp-row">
        <BarListStill index={4} tag="Open · the pressed look held, words kept" open />
        <BarListStill index={5} tag="Open, Tools focused" open tools={{ 'data-state': 'focus' }} />
        <BarListStill index={6} tag="Open, Search focused" open rows={{ search: { state: 'focus' } }} />
      </div>
      <div className="cp-row">
        <BarListStill index={7} tag="A row, hover · fine pointer only" open rows={{ import: { state: 'hover' } }} />
        <BarListStill index={8} tag="A row, pressed" open rows={{ import: { state: 'pressed' } }} />
        <BarListStill
          index={9}
          tag="On the Search page: Search is current (the subtle surface, as Search in the bar today)"
          open
          rows={{ search: { current: true } }}
        />
      </div>
      <div className="cp-row">
        <Live>
          <BarListLive />
        </Live>
      </div>
    </section>
  );
}

export function ComponentsActions() {
  const filled = 'Button · Filled';
  const outline = 'Button · Outline';
  return (
    <>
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
      <LinkSection />
      <StatusSection />
    </section>
    <section className="cp-board" data-board={AMENDMENT}>
      <Heading kind="section">Round 3 amendment</Heading>
      <BarButtonSection />
    </section>
    <section className="cp-board" data-board={BAR_LIST}>
      <Heading kind="section">Round 4 amendment</Heading>
      <BarListSection />
    </section>
    </>
  );
}
