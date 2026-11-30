// @vitest-environment jsdom
//
// The library Actions, InPlaceChoice, EntryList and EntryRow (Phase 13, COMP-01, D-07): the row of
// Buttons the choice and the panel share, the question answered where it was asked, and the list of
// things a person can open or clear. jsdom, mounted through React's real render cycle; the import
// check reads the source as text.
import { describe, it, expect } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Actions } from './Actions.jsx';
import { InPlaceChoice } from './InPlaceChoice.jsx';
import { EntryList, EntryRow } from './EntryRow.jsx';
import { Button } from './Button.jsx';
import { TextLink } from './TextLink.jsx';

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

describe('the new library files', () => {
  it.each(['Actions', 'InPlaceChoice', 'EntryRow'])('%s.jsx imports its own stylesheet and no store, domain or old shared control', (name) => {
    const source = readFileSync(path.join(HERE, `${name}.jsx`), 'utf8');
    expect(source).toContain(`import './${name}.css';`);
    expect(source).not.toMatch(/from '\.\.\/\.\.\/(store|domain)/);
    expect(source).not.toMatch(/from '\.\.\/(Button|Checkbox|Radio|Select)\.jsx'/);
    expect(source).not.toMatch(/dangerouslySetInnerHTML/);
  });
});
