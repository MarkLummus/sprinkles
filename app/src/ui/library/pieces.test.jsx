// @vitest-environment jsdom
//
// The library Actions, InPlaceChoice, EntryList, EntryRow, StatePanel, ReadingLayout and BarList (Phase 13,
// COMP-01, D-07): the row of Buttons the choice and the panel share, the question answered where it was
// asked, the list of things a person can open or clear, the panel that stands in for a page, and the
// page that is read. jsdom, mounted through React's real render cycle; the import
// check reads the source as text.
import { describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Actions } from './Actions.jsx';
import { StatePanel } from './StatePanel.jsx';
import { ReadingLayout } from './ReadingLayout.jsx';
import { InPlaceChoice } from './InPlaceChoice.jsx';
import { EntryList, EntryRow } from './EntryRow.jsx';
import { Body } from './Body.jsx';
import { Button } from './Button.jsx';
import { Heading } from './Heading.jsx';
import { Steps, Step } from './Steps.jsx';
import { TextLink } from './TextLink.jsx';
import { BarList } from './BarList.jsx';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<MemoryRouter>{element}</MemoryRouter>);
  });
  return {
    container,
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

const quiet = (fn) => {
  const original = console.error;
  console.error = () => {};
  try {
    return fn();
  } finally {
    console.error = original;
  }
};

// A bubbling, cancelable keydown, dispatched inside act on the element given.
function pressKey(element, key) {
  act(() => {
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
}

// Counts the Escape keydowns that reach document in the bubble phase; stop() removes the listener.
function countEscapesAtDocument() {
  let seen = 0;
  const listener = (event) => {
    if (event.key === 'Escape') seen += 1;
  };
  document.addEventListener('keydown', listener);
  return { count: () => seen, stop: () => document.removeEventListener('keydown', listener) };
}

describe('library Actions', () => {
  it('renders div.sc-acts holding its children in the order given', () => {
    const { container, unmount } = mount(
      <Actions>
        <Button variant="outline">Cancel</Button>
        <Button>Sign out</Button>
        <Button variant="outline">Remove copy</Button>
      </Actions>,
    );
    const acts = container.querySelector('div.sc-acts');
    expect(acts).not.toBeNull();
    expect([...acts.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Cancel', 'Sign out', 'Remove copy']);
    unmount();
  });
});

describe('library InPlaceChoice', () => {
  it('renders div.sc-choice with a block Heading of its question, then the Actions with its Buttons in the caller order', () => {
    const { container, unmount } = mount(
      <InPlaceChoice question="Keep this device's copy?">
        <Button variant="outline">Cancel</Button>
        <Button>Sign out and keep copy</Button>
      </InPlaceChoice>,
    );
    const choice = container.querySelector('div.sc-choice');
    expect(choice).not.toBeNull();
    const heading = choice.firstElementChild;
    expect(heading.tagName).toBe('H3');
    expect(heading.className).toBe('sc-h3');
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(heading.textContent).toBe("Keep this device's copy?");
    const acts = choice.querySelector('div.sc-acts');
    expect(acts.previousElementSibling).toBe(heading);
    expect([...acts.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Cancel', 'Sign out and keep copy']);
    unmount();
  });

  it('puts focus on its question once on mount', () => {
    const { container, unmount } = mount(
      <InPlaceChoice question="Keep this device's copy?">
        <Button variant="outline">Cancel</Button>
      </InPlaceChoice>,
    );
    expect(document.activeElement).toBe(container.querySelector('.sc-choice > .sc-h3'));
    unmount();
  });

  it('moves no focus on mount when questionState is given, and carries it as data-state', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    const { container, unmount } = mount(
      <InPlaceChoice question="Keep this device's copy?" questionState="focus">
        <Button variant="outline">Cancel</Button>
      </InPlaceChoice>,
    );
    expect(document.activeElement).toBe(outside);
    expect(container.querySelector('.sc-choice > .sc-h3').getAttribute('data-state')).toBe('focus');
    unmount();
    outside.remove();
  });

  it('draws no warning line without warnings, and one p.sc-choice__warn per warning, led by that warning\'s own mark', () => {
    const none = mount(
      <InPlaceChoice question="Keep this device's copy?">
        <Button>Sign out</Button>
      </InPlaceChoice>,
    );
    expect(none.container.querySelector('.sc-choice__warn')).toBeNull();
    none.unmount();

    const two = mount(
      <InPlaceChoice
        question="Keep this device's copy?"
        warnings={[
          { mark: 'attention', text: '3 changes have not been sent. They stay on this device only.' },
          { mark: 'offline', text: 'No connection. This device signs out fully when it next connects.' },
        ]}
      >
        <Button>Sign out</Button>
      </InPlaceChoice>,
    );
    const lines = two.container.querySelectorAll('p.sc-choice__warn');
    expect(lines).toHaveLength(2);
    expect(lines[0].firstElementChild.tagName.toLowerCase()).toBe('svg');
    expect(lines[0].firstElementChild.getAttribute('class')).toBe('sc-mark');
    expect(lines[0].querySelector('path')).not.toBeNull();
    expect(lines[0].querySelector('circle').getAttribute('r')).toBe('1.2');
    expect(lines[0].querySelector('span').textContent).toBe('3 changes have not been sent. They stay on this device only.');
    expect(lines[1].querySelector('line')).not.toBeNull();
    expect(lines[1].querySelector('circle').getAttribute('r')).toBe('7');
    expect(lines[1].querySelector('span').textContent).toBe('No connection. This device signs out fully when it next connects.');
    // The warning lines sit between the question and the Buttons.
    expect(lines[0].previousElementSibling.tagName).toBe('H3');
    expect(lines[1].nextElementSibling.className).toBe('sc-acts');
    two.unmount();
  });

  it('throws on a warning that names an unknown mark', () => {
    expect(() =>
      quiet(() =>
        mount(
          <InPlaceChoice question="Keep this device's copy?" warnings={[{ mark: 'danger', text: 'Careful' }]}>
            <Button>Sign out</Button>
          </InPlaceChoice>,
        ),
      ),
    ).toThrow(/unknown kind "danger"/);
  });

  it('renders its words as text, not markup, and drops className and style', () => {
    const { container, unmount } = mount(
      <InPlaceChoice
        question="<b>Keep?</b>"
        warnings={[{ mark: 'attention', text: '<i>Unsent</i>' }]}
        className="mine"
        style={{ color: 'red' }}
      >
        <Button>Sign out</Button>
      </InPlaceChoice>,
    );
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('i')).toBeNull();
    expect(container.querySelector('.sc-choice > .sc-h3').textContent).toBe('<b>Keep?</b>');
    const choice = container.querySelector('.sc-choice');
    expect(choice.className).toBe('sc-choice');
    expect(choice.getAttribute('style')).toBeNull();
    unmount();
  });

  it('Escape on the question or on any Button calls onCancel once per press, stops there, and calls no Button\'s own onClick', () => {
    const onCancel = vi.fn();
    const clicks = [vi.fn(), vi.fn(), vi.fn()];
    const { container, unmount } = mount(
      <InPlaceChoice question="Keep this device's copy?" onCancel={onCancel}>
        <Button variant="outline" onClick={clicks[0]}>Cancel</Button>
        <Button onClick={clicks[1]}>Sign out and keep copy</Button>
        <Button variant="outline" onClick={clicks[2]}>Sign out and remove copy</Button>
      </InPlaceChoice>,
    );
    const escapes = countEscapesAtDocument();
    const choice = container.querySelector('.sc-choice');
    pressKey(choice.querySelector('.sc-h3'), 'Escape');
    expect(onCancel).toHaveBeenCalledTimes(1);
    [...choice.querySelectorAll('.sc-acts button')].forEach((button, index) => {
      act(() => button.focus());
      pressKey(button, 'Escape');
      expect(onCancel).toHaveBeenCalledTimes(index + 2);
    });
    clicks.forEach((click) => expect(click).not.toHaveBeenCalled());
    expect(escapes.count()).toBe(0);
    expect(choice.getAttributeNames()).toEqual(['class']);
    escapes.stop();
    unmount();
  });

  it('keys other than Escape never call onCancel', () => {
    const onCancel = vi.fn();
    const { container, unmount } = mount(
      <InPlaceChoice question="Keep this device's copy?" onCancel={onCancel}>
        <Button variant="outline">Cancel</Button>
      </InPlaceChoice>,
    );
    pressKey(container.querySelector('.sc-choice .sc-h3'), 'Enter');
    pressKey(container.querySelector('.sc-choice .sc-acts button'), 'Tab');
    expect(onCancel).not.toHaveBeenCalled();
    unmount();
  });

  it('a choice without onCancel lets Escape travel on and stays as drawn', () => {
    const { container, unmount } = mount(
      <InPlaceChoice question="Keep this device's copy?" questionState="focus">
        <Button variant="outline">Cancel</Button>
      </InPlaceChoice>,
    );
    const escapes = countEscapesAtDocument();
    const choice = container.querySelector('.sc-choice');
    pressKey(choice.querySelector('.sc-h3'), 'Escape');
    pressKey(choice.querySelector('.sc-acts button'), 'Escape');
    expect(escapes.count()).toBe(2);
    expect(choice.getAttributeNames()).toEqual(['class']);
    escapes.stop();
    unmount();
  });
});

describe('library EntryList and EntryRow', () => {
  it('renders ul.sc-entries holding li.sc-entry rows: what, what happened (quiet), and the actions at the right', () => {
    const { container, unmount } = mount(
      <EntryList>
        <EntryRow
          what="Batch 12 Nov, Pineapple"
          happened="Changed on two devices. Last change was kept."
          actions={
            <>
              <TextLink to="/components">Open batch</TextLink>
              <Button variant="word">Clear</Button>
            </>
          }
        />
        <EntryRow what="Coconut, version 2" happened="Edit arrived late." />
      </EntryList>,
    );
    const list = container.querySelector('ul.sc-entries');
    expect(list).not.toBeNull();
    const rows = list.querySelectorAll(':scope > li.sc-entry');
    expect(rows).toHaveLength(2);
    const first = rows[0];
    expect(first.firstElementChild.tagName).toBe('DIV');
    expect(first.querySelector('p.sc-entry__what').textContent).toBe('Batch 12 Nov, Pineapple');
    const happened = first.querySelector('p.sc-body.sc-body--quiet');
    expect(happened.textContent).toBe('Changed on two devices. Last change was kept.');
    const acts = first.querySelector('span.sc-entry__acts');
    expect(acts).not.toBeNull();
    expect(acts.previousElementSibling).toBe(first.firstElementChild);
    expect(acts.querySelector('a.sc-link').textContent).toBe('Open batch');
    expect(acts.querySelector('button.sc-link--word').textContent).toBe('Clear');
    unmount();
  });

  it('draws no action group for a row without actions', () => {
    const { container, unmount } = mount(
      <EntryList>
        <EntryRow what="Coconut, version 2" happened="Edit arrived late." />
      </EntryList>,
    );
    expect(container.querySelector('.sc-entry__acts')).toBeNull();
    expect(container.querySelector('li.sc-entry').children).toHaveLength(1);
    unmount();
  });

  it('renders its words as text, not markup, and drops className and style', () => {
    const { container, unmount } = mount(
      <EntryList className="mine" style={{ color: 'red' }}>
        <EntryRow what="<b>Batch</b>" happened="<i>Kept</i>" className="mine" style={{ color: 'red' }} />
      </EntryList>,
    );
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('i')).toBeNull();
    expect(container.querySelector('.sc-entry__what').textContent).toBe('<b>Batch</b>');
    const list = container.querySelector('ul.sc-entries');
    const row = container.querySelector('li.sc-entry');
    expect(list.className).toBe('sc-entries');
    expect(list.getAttribute('style')).toBeNull();
    expect(row.className).toBe('sc-entry');
    expect(row.getAttribute('style')).toBeNull();
    unmount();
  });
});

describe('library StatePanel', () => {
  it('renders div.sc-panel: a page Heading of its title, a Body, the count and the Actions in that order', () => {
    const { container, unmount } = mount(
      <StatePanel
        title="Getting your copy"
        body="Recipes are being copied."
        count="120 of 340"
        actions={<TextLink to="/x">Privacy and network policy</TextLink>}
      />,
    );
    const panel = container.querySelector('div.sc-panel');
    expect(panel).not.toBeNull();
    const parts = [...panel.children];
    expect(parts.map((part) => part.tagName)).toEqual(['H1', 'P', 'P', 'DIV']);
    expect(parts[0].className).toBe('sc-h1');
    expect(parts[0].getAttribute('tabindex')).toBe('-1');
    expect(parts[0].textContent).toBe('Getting your copy');
    expect(parts[1].className).toBe('sc-body');
    expect(parts[2].className).toBe('sc-count');
    expect(parts[2].textContent).toBe('120 of 340');
    expect(parts[3].className).toBe('sc-acts');
    expect(parts[3].querySelector('a.sc-link').textContent).toBe('Privacy and network policy');
    unmount();
  });

  it('the fifth variant, no page (decision 46): a title, a line and one TextLink to / as its actions', () => {
    const { container, unmount } = mount(
      <StatePanel title="Page not found" body="Sprinkles has no page at this address." actions={<TextLink to="/">Home</TextLink>} />,
    );
    const panel = container.querySelector('div.sc-panel');
    expect([...panel.children].map((part) => part.tagName)).toEqual(['H1', 'P', 'DIV']);
    expect(panel.children[0].className).toBe('sc-h1');
    expect(panel.children[0].getAttribute('tabindex')).toBe('-1');
    expect(panel.children[2].className).toBe('sc-acts');
    expect(panel.children[2].children).toHaveLength(1);
    const link = panel.children[2].querySelector('a.sc-ring.sc-link');
    expect(link.getAttribute('data-look')).toBe('app');
    expect(link.getAttribute('tabindex')).toBe('0');
    expect(link.getAttribute('href')).toBe('/');
    expect(link.textContent).toBe('Home');
    expect(panel.querySelector('.sc-count')).toBeNull();
    expect(panel.querySelector('button')).toBeNull();
    unmount();
  });

  it('draws no count line without a count and no button row without actions', () => {
    const { container, unmount } = mount(<StatePanel title="Signed out" body="A copy is kept on this device." />);
    expect(container.querySelector('.sc-count')).toBeNull();
    expect(container.querySelector('.sc-acts')).toBeNull();
    expect(container.querySelector('.sc-panel').children).toHaveLength(2);
    unmount();
  });

  it('hands its title to titleRef, and renders its words as text, not markup', () => {
    const ref = { current: null };
    const { container, unmount } = mount(<StatePanel title="<b>Ready</b>" titleRef={ref} body="<i>Done</i>" count="<u>1</u>" />);
    expect(ref.current).toBe(container.querySelector('h1'));
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('i')).toBeNull();
    expect(container.querySelector('u')).toBeNull();
    expect(container.querySelector('h1').textContent).toBe('<b>Ready</b>');
    unmount();
  });

  it('drops className and style', () => {
    const { container, unmount } = mount(<StatePanel title="Ready" body="Done" className="mine" style={{ color: 'red' }} />);
    const panel = container.querySelector('div.sc-panel');
    expect(panel.className).toBe('sc-panel');
    expect(panel.getAttribute('style')).toBeNull();
    unmount();
  });
});

describe('library ReadingLayout', () => {
  it('renders div.sc-read: the back element first, a page Heading, the date line, then the caller\'s sections', () => {
    const { container, unmount } = mount(
      <ReadingLayout back={<TextLink variant="back" to="/x">This device</TextLink>} title="Privacy and network policy" date="Changed 29 Nov 2026">
        <Heading kind="section">What is sent</Heading>
        <Body>Words.</Body>
      </ReadingLayout>,
    );
    const read = container.querySelector('div.sc-read');
    expect(read).not.toBeNull();
    const parts = [...read.children];
    expect(parts.map((part) => part.tagName)).toEqual(['A', 'H1', 'P', 'H2', 'P']);
    expect(parts[0].className).toContain('sc-link--back');
    expect(parts[1].className).toBe('sc-h1');
    expect(parts[1].getAttribute('tabindex')).toBe('-1');
    expect(parts[2].className).toBe('sc-date');
    expect(parts[2].textContent).toBe('Changed 29 Nov 2026');
    expect(parts[3].className).toBe('sc-h2');
    expect(read.className).toBe('sc-read');
    unmount();
  });

  it('given a date renders the date line and no sc-read--undated (the markup as before decision 44)', () => {
    const { container, unmount } = mount(<ReadingLayout title="Privacy and network policy" date="Changed 29 Nov 2026" />);
    expect(container.querySelector('.sc-date').textContent).toBe('Changed 29 Nov 2026');
    expect(container.querySelector('.sc-read--undated')).toBeNull();
    expect(container.querySelector('.sc-read').className).toBe('sc-read');
    unmount();
  });

  it('given no date leaves the date line out of the markup and carries sc-read--undated (decision 44)', () => {
    const { container, unmount } = mount(
      <ReadingLayout title="This device">
        <Body>Words.</Body>
      </ReadingLayout>,
    );
    const read = container.querySelector('div.sc-read');
    expect(read.className).toBe('sc-read sc-read--undated');
    expect(container.querySelector('.sc-date')).toBeNull();
    expect([...read.children].map((part) => part.tagName)).toEqual(['H1', 'P']);
    unmount();
  });

  it('hands its title to titleRef, renders its words as text, and drops className and style', () => {
    const ref = { current: null };
    const { container, unmount } = mount(<ReadingLayout title="<b>Policy</b>" titleRef={ref} date="<i>Today</i>" className="mine" style={{ color: 'red' }} />);
    expect(ref.current).toBe(container.querySelector('h1'));
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('i')).toBeNull();
    const read = container.querySelector('div.sc-read');
    expect(read.className).toBe('sc-read');
    expect(read.getAttribute('style')).toBeNull();
    unmount();
  });

  it('keeps 6px (--gap-xs) under the Page title: the second value of the title\'s margin-block (sketch 018 decision 40)', () => {
    const css = readFileSync(path.join(HERE, 'ReadingLayout.css'), 'utf8');
    expect(css).toMatch(/\.sc-read \.sc-h1\s*\{[^}]*margin-block:\s*var\(--gap-s\)\s+var\(--gap-xs\);/);
  });

  it('puts 12px (--gap-s) above a paragraph after a paragraph and above a Steps list before or after one (sketch 018 decision 38)', () => {
    const css = readFileSync(path.join(HERE, 'ReadingLayout.css'), 'utf8');
    const rule = css.match(/([^{}]*)\{\s*margin-top:\s*var\(--gap-s\);\s*\}/);
    expect(rule).not.toBeNull();
    const selectors = rule[1].split(',').map((part) => part.trim());
    expect(selectors).toEqual(['.sc-read .sc-body + .sc-body', '.sc-read .sc-body + .sc-steps', '.sc-read .sc-steps + .sc-body']);
  });

  it('renders Body, Body, Steps, Body after the back link, title and date line, in the caller\'s order', () => {
    const { container, unmount } = mount(
      <ReadingLayout back={<TextLink variant="back" to="/x">This device</TextLink>} title="Policy" date="Changed 30 Nov 2026">
        <Body>One.</Body>
        <Body>Two.</Body>
        <Steps>
          <Step lead="First.">Words.</Step>
          <Step>More words.</Step>
        </Steps>
        <Body>Three.</Body>
      </ReadingLayout>,
    );
    const read = container.querySelector('div.sc-read');
    expect([...read.children].map((part) => `${part.tagName}${part.className ? `.${part.className}` : ''}`).map((name) => name.replace(/\.sc-ring.*$/, ''))).toEqual([
      'A',
      'H1.sc-h1',
      'P.sc-date',
      'P.sc-body',
      'P.sc-body',
      'OL.sc-steps',
      'P.sc-body',
    ]);
    unmount();
  });
});

describe('library BarList', () => {
  it('drops className and style, open and closed (decision 45, COMP-01)', () => {
    for (const open of [false, true]) {
      const { container, unmount } = mount(
        <BarList icon="tools" label="Tools" open={open} onOpenChange={() => {}} rows={[{ icon: 'search', words: 'Search', to: '/x' }]} className="mine" style={{ color: 'red' }} />,
      );
      const wrapper = container.querySelector('div.sc-barlist');
      expect(wrapper.className).toBe('sc-barlist');
      for (const node of container.querySelectorAll('*')) expect(node.hasAttribute('style')).toBe(false);
      expect(container.querySelector('.mine')).toBeNull();
      unmount();
    }
  });
});

describe('the composites set a heading\'s vertical margins as margin-block (13-03 port rule 8)', () => {
  it.each([
    ['StatePanel', /\.sc-panel \.sc-h1\s*\{[^}]*margin-block:/],
    ['ReadingLayout', /\.sc-read \.sc-h1\s*\{[^}]*margin-block:/],
    ['ReadingLayout', /\.sc-read \.sc-h2\s*\{[^}]*margin-block:/],
  ])('%s.css: %s', (name, pattern) => {
    const css = readFileSync(path.join(HERE, `${name}.css`), 'utf8');
    expect(css).toMatch(pattern);
    expect(css).not.toMatch(/\.sc-h[12]\s*\{[^}]*margin:/);
  });
});

describe('the new library files', () => {
  it.each(['Actions', 'InPlaceChoice', 'EntryRow', 'StatePanel', 'ReadingLayout', 'Steps', 'BarList'])('%s.jsx imports its own stylesheet and no store, domain or old shared control', (name) => {
    const source = readFileSync(path.join(HERE, `${name}.jsx`), 'utf8');
    expect(source).toContain(`import './${name}.css';`);
    expect(source).not.toMatch(/from '\.\.\/\.\.\/(store|domain)/);
    expect(source).not.toMatch(/from '\.\.\/(Button|Checkbox|Radio|Select)\.jsx'/);
    expect(source).not.toMatch(/dangerouslySetInnerHTML/);
  });
});
