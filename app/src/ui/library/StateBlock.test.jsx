// @vitest-environment jsdom
//
// The library ResultLine and StateBlock (Phase 13, COMP-01, D-07): the Result line, plain or advice,
// left out of the markup when it has no words; and the State block that says one state and offers at
// most one action. jsdom, mounted through React's real render cycle; the import check reads the
// source as text.
import { describe, it, expect } from 'vitest';
import { act, createRef, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ResultLine } from './ResultLine.jsx';
import { StateBlock } from './StateBlock.jsx';
import { Button } from './Button.jsx';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  return {
    container,
    node: container.firstElementChild,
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

describe('library ResultLine', () => {
  it.each([null, undefined, '', false])('renders nothing when its words are %j', (words) => {
    const { container, unmount } = mount(<ResultLine>{words}</ResultLine>);
    expect(container.innerHTML).toBe('');
    unmount();
  });

  it('plain renders p.sc-result holding the words', () => {
    const { node, unmount } = mount(<ResultLine>Sent 14:02</ResultLine>);
    expect(node.tagName).toBe('P');
    expect(node.className).toBe('sc-result');
    expect(node.textContent).toBe('Sent 14:02');
    unmount();
  });

  it('advice renders div.sc-advice with a block Heading over a Body', () => {
    const { node, unmount } = mount(
      <ResultLine variant="advice" title="Add Sprinkles to Home Screen">
        Tap Share, then Add to Home Screen.
      </ResultLine>,
    );
    expect(node.tagName).toBe('DIV');
    expect(node.className).toBe('sc-advice');
    const [heading, body] = node.children;
    expect(heading.tagName).toBe('H3');
    expect(heading.className).toBe('sc-h3');
    expect(heading.textContent).toBe('Add Sprinkles to Home Screen');
    expect(body.tagName).toBe('P');
    expect(body.className).toBe('sc-body');
    expect(body.textContent).toBe('Tap Share, then Add to Home Screen.');
    unmount();
  });

  it('advice with no words renders nothing', () => {
    const { container, unmount } = mount(<ResultLine variant="advice" title="Title" />);
    expect(container.innerHTML).toBe('');
    unmount();
  });

  it('renders words as text, never as markup', () => {
    const { node, unmount } = mount(<ResultLine>{'<b>bold</b>'}</ResultLine>);
    expect(node.querySelector('b')).toBeNull();
    expect(node.textContent).toBe('<b>bold</b>');
    unmount();
  });

  it('drops className and style', () => {
    const { node, unmount } = mount(
      <ResultLine className="x" style={{ color: 'red' }}>
        Words
      </ResultLine>,
    );
    expect(node.className).toBe('sc-result');
    expect(node.hasAttribute('style')).toBe(false);
    unmount();
  });
});

describe('library StateBlock', () => {
  it('renders section.sc-state with a lead-size mark, the words and the action, in the board order', () => {
    const { node, unmount } = mount(
      <StateBlock mark="up-to-date" lead="Up to date" detail="Last sent 14:02." action={<Button variant="outline">Send now</Button>} />,
    );
    expect(node.tagName).toBe('SECTION');
    expect(node.className).toBe('sc-state');
    const [mark, words, button] = node.children;
    expect(mark.tagName.toLowerCase()).toBe('svg');
    expect(mark.getAttribute('class')).toBe('sc-state__mark');
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(words.tagName).toBe('DIV');
    expect(words.className).toBe('sc-state__words');
    const [lead, detail] = words.children;
    expect(lead.tagName).toBe('H2');
    expect(lead.className).toBe('sc-lead');
    expect(lead.getAttribute('tabindex')).toBe('-1');
    expect(lead.textContent).toBe('Up to date');
    expect(detail.className).toBe('sc-body');
    expect(detail.textContent).toBe('Last sent 14:02.');
    expect(words.children).toHaveLength(2);
    expect(button.tagName).toBe('BUTTON');
    expect(button.textContent).toBe('Send now');
    unmount();
  });

  it('without an action and without a result it draws no button and no result line', () => {
    const { node, unmount } = mount(<StateBlock mark="up-to-date" lead="Up to date" detail="Last sent 12 Nov, 14:02." />);
    expect(node.querySelector('button')).toBeNull();
    expect(node.querySelector('.sc-result')).toBeNull();
    expect(node.children).toHaveLength(2);
    unmount();
  });

  it('draws a plain Result line after the detail once the caller gives one', () => {
    const { node, unmount } = mount(
      <StateBlock mark="offline" lead="Offline" detail="Kept on this device." result="No connection. Changes stay on this device." />,
    );
    const words = node.querySelector('.sc-state__words');
    expect(words.children).toHaveLength(3);
    expect(words.children[2].tagName).toBe('P');
    expect(words.children[2].className).toBe('sc-result');
    expect(words.children[2].textContent).toBe('No connection. Changes stay on this device.');
    unmount();
  });

  it('gives its Lead to leadRef and passes leadState through as data-state; with no leadState there is no data-state', () => {
    const ref = createRef();
    const focused = mount(<StateBlock mark="offline" lead="Offline" leadRef={ref} leadState="focus" detail="Detail." />);
    expect(ref.current).toBe(focused.node.querySelector('h2'));
    expect(ref.current.getAttribute('data-state')).toBe('focus');
    focused.unmount();
    const plain = mount(<StateBlock mark="offline" lead="Offline" detail="Detail." />);
    expect(plain.node.querySelector('h2').hasAttribute('data-state')).toBe(false);
    plain.unmount();
  });

  it('its Lead takes focus when the caller moves it there', () => {
    const ref = createRef();
    const { unmount } = mount(<StateBlock mark="offline" lead="Offline" leadRef={ref} detail="Detail." />);
    act(() => ref.current.focus());
    expect(document.activeElement).toBe(ref.current);
    unmount();
  });

  it('throws on an unknown mark, through StatusMark', () => {
    expect(() => quiet(() => mount(<StateBlock mark="happy" lead="Lead" detail="Detail." />))).toThrow(/unknown kind/);
  });

  it('throws on an array of two Buttons as its action', () => {
    const two = [<Button key="a">One</Button>, <Button key="b">Two</Button>];
    expect(() => quiet(() => mount(<StateBlock mark="waiting" lead="Lead" detail="Detail." action={two} />))).toThrow(/one action/);
  });

  it('throws on a Fragment holding two Buttons as its action', () => {
    const fragment = (
      <>
        <Button>One</Button>
        <Button>Two</Button>
      </>
    );
    expect(() => quiet(() => mount(<StateBlock mark="waiting" lead="Lead" detail="Detail." action={fragment} />))).toThrow(/one action/);
    const explicit = (
      <Fragment>
        <Button>One</Button>
      </Fragment>
    );
    expect(() => quiet(() => mount(<StateBlock mark="waiting" lead="Lead" detail="Detail." action={explicit} />))).toThrow(/one action/);
  });

  it('renders words as text, never as markup', () => {
    const { node, unmount } = mount(<StateBlock mark="waiting" lead={'<i>x</i>'} detail={'<b>y</b>'} result={'<u>z</u>'} />);
    expect(node.querySelector('i, b, u')).toBeNull();
    expect(node.textContent).toContain('<i>x</i>');
    unmount();
  });

  it('drops className and style', () => {
    const { node, unmount } = mount(
      <StateBlock mark="waiting" lead="Lead" detail="Detail." className="x" style={{ color: 'red' }} />,
    );
    expect(node.className).toBe('sc-state');
    expect(node.hasAttribute('style')).toBe(false);
    unmount();
  });

  it('imports only react, the library pieces it draws and its own stylesheet', () => {
    for (const file of ['ResultLine.jsx', 'StateBlock.jsx']) {
      const source = readFileSync(path.join(HERE, file), 'utf8');
      const specifiers = [...source.matchAll(/^import\s[^;]*?from\s+'([^']+)'|^import\s+'([^']+)'/gm)].map((m) => m[1] ?? m[2]);
      for (const specifier of specifiers) {
        expect(specifier, `${file} imports ${specifier}`).toMatch(/^(react|\.\/(Heading|Body|StatusMark|ResultLine)\.jsx|\.\/(ResultLine|StateBlock)\.css)$/);
      }
    }
  });
});

// 261224-gjd (TR_Draft): the block can list entries, the kept words, after its detail.
describe('library StateBlock entries', () => {
  const entries = [
    { label: 'Why', text: 'Too sweet.' },
    { label: 'Dextrose', text: '88 g' },
    { label: 'Dextrose', text: '<b>not markup</b>' },
  ];

  it('draws them as a list of terms after the detail, as text, and takes the entries class', () => {
    const { node, unmount } = mount(<StateBlock mark="attention" lead="Kept" detail="Why it stands." entries={entries} action={<Button>Discard</Button>} />);
    expect(node.className).toBe('sc-state sc-state--entries');
    const list = node.querySelector('dl.sc-state__entries');
    expect(list.previousElementSibling.textContent).toBe('Why it stands.');
    expect([...list.children].map((child) => `${child.tagName} ${child.textContent}`)).toEqual(['DT Why', 'DD Too sweet.', 'DT Dextrose', 'DD 88 g', 'DT Dextrose', 'DD <b>not markup</b>']);
    expect(list.querySelector('b')).toBeNull();
    unmount();
  });

  it.each([undefined, []])('with entries %j it is the block as before', (none) => {
    const { node, unmount } = mount(<StateBlock mark="up-to-date" lead="Up to date" detail="Last sent 14:02." entries={none} />);
    expect(node.className).toBe('sc-state');
    expect(node.querySelector('dl')).toBeNull();
    unmount();
  });

  it('its stylesheet: top aligned, a name column, one column under 724', () => {
    const css = readFileSync(path.join(HERE, 'StateBlock.css'), 'utf8');
    expect(css).toMatch(/\.sc-state--entries\s*{[^}]*align-items:\s*flex-start/);
    expect(css).toMatch(/\.sc-state__entries\s*{[^}]*grid-template-columns:\s*fit-content\(50%\) minmax\(0, 1fr\)/);
    expect(css.slice(css.indexOf('@media'))).toMatch(/\.sc-state__entries\s*{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/);
  });
});
