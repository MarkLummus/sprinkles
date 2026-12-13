// @vitest-environment jsdom
//
// The library StatusMark and BarStatusItem (Phase 13, COMP-01, D-07, D-17 as amended by Mark on
// 2026-11-30): the five still Status marks, and the bar item that says the sync state, which takes
// a state and the caller's words and nothing else. jsdom, mounted through React's real render cycle
// inside a MemoryRouter; the import check reads the source as text.
import { describe, it, expect } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { StatusMark } from './StatusMark.jsx';
import { BarStatusItem } from './BarStatusItem.jsx';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<MemoryRouter initialEntries={['/']}>{element}</MemoryRouter>);
  });
  return {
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

// The board's five marks, child by child (actions-and-places.html, "Bar status item").
const MARKS = {
  'up-to-date': [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],
  waiting: [['circle', { cx: '12', cy: '12', r: '7' }]],
  sending: [
    ['path', { d: 'M12 20V5' }],
    ['path', { d: 'M6 11l6-6 6 6' }],
  ],
  offline: [
    ['circle', { cx: '12', cy: '12', r: '7' }],
    ['line', { x1: '7.05', y1: '7.05', x2: '16.95', y2: '16.95' }],
  ],
  attention: [
    ['path', { d: 'M12 4.5v10' }],
    ['circle', { cx: '12', cy: '19', r: '1.2' }],
  ],
};

describe('library StatusMark', () => {
  it.each(Object.entries(MARKS))('%s draws the board\'s shapes in a still, aria-hidden 24 viewBox svg', (kind, shapes) => {
    const { node, unmount } = mount(<StatusMark kind={kind} />);
    expect(node.tagName.toLowerCase()).toBe('svg');
    expect(node.getAttribute('class')).toBe('sc-mark');
    expect(node.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(node.getAttribute('fill')).toBe('none');
    expect(node.getAttribute('stroke')).toBe('currentColor');
    expect(node.getAttribute('stroke-width')).toBe('1.5');
    expect(node.getAttribute('aria-hidden')).toBe('true');
    expect(node.children).toHaveLength(shapes.length);
    shapes.forEach(([tag, attrs], i) => {
      expect(node.children[i].tagName.toLowerCase()).toBe(tag);
      for (const [name, value] of Object.entries(attrs)) expect(node.children[i].getAttribute(name), `${kind} ${tag} ${name}`).toBe(value);
    });
    unmount();
  });

  it('lead takes the lead line\'s class sc-state__mark', () => {
    const { node, unmount } = mount(<StatusMark kind="offline" lead />);
    expect(node.getAttribute('class')).toBe('sc-state__mark');
    unmount();
  });

  it('an unknown kind is a caller bug and throws', () => {
    expect(() => quiet(() => mount(<StatusMark kind="syncing" />))).toThrow(/kind/);
  });
});

describe('library BarStatusItem', () => {
  it('renders an anchor to the destination, tabindex "0", the ring and status classes, data-status, the matching mark, then the words', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="waiting">
        3 changes waiting
      </BarStatusItem>,
    );
    expect(node.tagName).toBe('A');
    expect(node.getAttribute('href')).toBe('/components');
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.className).toBe('sc-ring sc-status');
    expect(node.getAttribute('data-status')).toBe('waiting');
    expect(node.hasAttribute('aria-current')).toBe(false);
    const svg = node.firstElementChild;
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('class')).toBe('sc-mark');
    expect(svg.children).toHaveLength(1);
    expect(svg.firstElementChild.tagName.toLowerCase()).toBe('circle');
    expect(node.lastChild.nodeType).toBe(Node.TEXT_NODE);
    expect(node.textContent).toBe('3 changes waiting');
    unmount();
  });

  it.each(Object.keys(MARKS))('state "%s" draws its own mark and says its state in data-status', (state) => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state={state}>
        Words
      </BarStatusItem>,
    );
    expect(node.getAttribute('data-status')).toBe(state);
    expect(node.querySelectorAll('svg > *')).toHaveLength(MARKS[state].length);
    unmount();
  });

  it('current adds aria-current "page" and stays a link', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="waiting" current>
        3 changes waiting
      </BarStatusItem>,
    );
    expect(node.tagName).toBe('A');
    expect(node.getAttribute('aria-current')).toBe('page');
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('keeps tabindex "0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="offline" tabIndex={-1}>
        Offline
      </BarStatusItem>,
    );
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('an unknown state is a caller bug and throws', () => {
    expect(() => quiet(() => mount(<BarStatusItem to="/components" state="syncing">Words</BarStatusItem>))).toThrow(/state/);
  });

  it('a className or style the caller passes does not reach the element', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="waiting" className="mine" style={{ color: 'red' }}>
        Words
      </BarStatusItem>,
    );
    expect(node.className).toBe('sc-ring sc-status');
    expect(node.hasAttribute('style')).toBe(false);
    unmount();
  });

  it('passes data-state and data-live through and hands a ref the anchor', () => {
    const ref = createRef();
    const { node, unmount } = mount(
      <BarStatusItem ref={ref} to="/components" state="waiting" data-state="hover" data-live="status-waiting">
        Words
      </BarStatusItem>,
    );
    expect(node.getAttribute('data-state')).toBe('hover');
    expect(node.getAttribute('data-live')).toBe('status-waiting');
    expect(ref.current).toBe(node);
    unmount();
  });

  it('renders the caller\'s words as text, never markup', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="attention">
        {'<b>Sign in again</b> · 3 waiting'}
      </BarStatusItem>,
    );
    expect(node.querySelector('b')).toBeNull();
    expect(node.textContent).toBe('<b>Sign in again</b> · 3 waiting');
    unmount();
  });

  it('with a second phrase the accessible name reads both phrases joined by " · "', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="attention" second="3 waiting">
        Update needed
      </BarStatusItem>,
    );
    expect(node.textContent).toBe('Update needed · 3 waiting');
    unmount();
  });

  it('puts the second phrase in sc-status__second inside one sc-status__words span with the caller\'s words; the link\'s children are the mark and that one span (review K76)', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="attention" second="3 waiting">
        Update needed
      </BarStatusItem>,
    );
    expect([...node.children].map((child) => child.tagName.toLowerCase() + '.' + child.getAttribute('class'))).toEqual([
      'svg.sc-mark',
      'span.sc-status__words',
    ]);
    const words = node.querySelector('.sc-status__words');
    const second = words.querySelector('.sc-status__second');
    expect(second).not.toBeNull();
    expect(second.parentElement).toBe(words);
    expect(second.textContent).toBe(' · 3 waiting');
    expect(words.firstChild.textContent).toBe('Update needed');
    unmount();
  });

  it('with the name "This device" and a second phrase the accessible name is "This device, Update needed · 3 waiting"; the name span is hidden and the visible words are the caller\'s only (review K75)', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="attention" name="This device" second="3 waiting">
        Update needed
      </BarStatusItem>,
    );
    expect(node.textContent).toBe('This device, Update needed · 3 waiting');
    const name = node.querySelector('.sc-status__name');
    expect(name).not.toBeNull();
    expect(name.textContent).toBe('This device, ');
    expect(node.firstElementChild).toBe(name);
    expect(node.querySelector('.sc-status__words').textContent).toBe('Update needed · 3 waiting');
    unmount();
  });

  it('a name alone leads the accessible name without a second phrase or a words span', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="waiting" name="This device">
        3 changes waiting
      </BarStatusItem>,
    );
    expect(node.textContent).toBe('This device, 3 changes waiting');
    expect(node.querySelector('.sc-status__second')).toBeNull();
    unmount();
  });

  it('without a second phrase or a name the markup is as before: the mark, then the words as text', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="waiting">
        3 changes waiting
      </BarStatusItem>,
    );
    expect(node.children).toHaveLength(1);
    expect(node.querySelector('.sc-status__words, .sc-status__second, .sc-status__name')).toBeNull();
    expect(node.lastChild.nodeType).toBe(Node.TEXT_NODE);
    unmount();
  });

  it('a className or style does not reach the element when a second phrase and a name are given', () => {
    const { node, unmount } = mount(
      <BarStatusItem to="/components" state="waiting" name="This device" second="1 waiting" className="mine" style={{ color: 'red' }}>
        Words
      </BarStatusItem>,
    );
    expect(node.className).toBe('sc-ring sc-status');
    expect(node.hasAttribute('style')).toBe(false);
    expect(node.hasAttribute('second')).toBe(false);
    expect(node.hasAttribute('name')).toBe(false);
    unmount();
  });

  it('BarStatusItem.css hides the second phrase from 983.98px down and the name at every width, by the clip pattern, so neither is laid out', () => {
    const css = readFileSync(path.join(HERE, 'BarStatusItem.css'), 'utf8');
    expect(css).toMatch(/@media \(max-width: 983\.98px\)\s*\{[^}]*\.sc-status__second\s*\{[^}]*position:\s*absolute/s);
    expect(css).toMatch(/\.sc-status__name[^{]*\{[^}]*position:\s*absolute[^}]*clip-path:\s*inset\(50%\)/s);
  });

  it('is pure (D-17): its source imports only react, react-router, StatusMark and its own stylesheets', () => {
    const source = readFileSync(path.join(HERE, 'BarStatusItem.jsx'), 'utf8');
    const specifiers = [...source.matchAll(/^import\b[^;]*?['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    expect(specifiers.length).toBeGreaterThan(0);
    const allowed = new Set(['react', 'react-router', './StatusMark.jsx', './base.css', './BarStatusItem.css']);
    for (const specifier of specifiers) expect(allowed.has(specifier), specifier).toBe(true);
    expect(specifiers).toContain('./StatusMark.jsx');
    expect(specifiers).toContain('./BarStatusItem.css');
  });
});
