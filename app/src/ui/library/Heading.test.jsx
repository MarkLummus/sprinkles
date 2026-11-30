// @vitest-environment jsdom
//
// The library Heading, Section and Body (Phase 13, COMP-01, D-04, A2, A7): the four heading roles
// with the board's elements and classes, each focusable by the app and never a Tab stop; a Section
// that holds a section heading over its children; and the body text role. jsdom, mounted through
// React's real render cycle, like Button.test.jsx.
import { describe, it, expect } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Heading, Section } from './Heading.jsx';
import { Body } from './Body.jsx';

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

describe('library Heading', () => {
  it.each([
    ['page', 'H1', 'sc-h1'],
    ['lead', 'H2', 'sc-lead'],
    ['section', 'H2', 'sc-h2'],
    ['block', 'H3', 'sc-h3'],
  ])('kind %s renders a %s with class %s and tabindex "-1"', (kind, tag, className) => {
    const { node, unmount } = mount(<Heading kind={kind}>Words</Heading>);
    expect(node.tagName).toBe(tag);
    expect(node.className).toBe(className);
    expect(node.getAttribute('tabindex')).toBe('-1');
    expect(node.textContent).toBe('Words');
    unmount();
  });

  it('defaults to the section heading', () => {
    const { node, unmount } = mount(<Heading>Words</Heading>);
    expect(node.tagName).toBe('H2');
    expect(node.className).toBe('sc-h2');
    unmount();
  });

  it('an unknown kind throws, since it is a caller bug', () => {
    const spy = () => {};
    const original = console.error;
    console.error = spy;
    try {
      expect(() => mount(<Heading kind="banner">Words</Heading>)).toThrow(/kind/);
    } finally {
      console.error = original;
    }
  });

  it('keeps tabindex "-1" when a caller passes tabIndex={0}: a heading is never a Tab stop', () => {
    const { node, unmount } = mount(<Heading tabIndex={0}>Words</Heading>);
    expect(node.getAttribute('tabindex')).toBe('-1');
    unmount();
  });

  it('a ref reaches the heading element and the app can focus it', () => {
    const ref = createRef();
    const { node, unmount } = mount(<Heading kind="page" ref={ref}>Words</Heading>);
    expect(ref.current).toBe(node);
    act(() => ref.current.focus());
    expect(document.activeElement).toBe(node);
    unmount();
  });

  it('data-state and data-live pass through; className and style do not', () => {
    const { node, unmount } = mount(
      <Heading kind="lead" data-state="focus" data-live="x" className="mine" style={{ color: 'red' }}>
        Words
      </Heading>,
    );
    expect(node.getAttribute('data-state')).toBe('focus');
    expect(node.getAttribute('data-live')).toBe('x');
    expect(node.className).toBe('sc-lead');
    expect(node.hasAttribute('style')).toBe(false);
    unmount();
  });
});

describe('library Section', () => {
  it('renders div.sc-section holding a section heading with its title, then its children', () => {
    const { node, unmount } = mount(
      <Section title="This device">
        <p>child</p>
      </Section>,
    );
    expect(node.tagName).toBe('DIV');
    expect(node.className).toBe('sc-section');
    expect(node.children).toHaveLength(2);
    expect(node.children[0].tagName).toBe('H2');
    expect(node.children[0].className).toBe('sc-h2');
    expect(node.children[0].getAttribute('tabindex')).toBe('-1');
    expect(node.children[0].textContent).toBe('This device');
    expect(node.children[1].textContent).toBe('child');
    unmount();
  });

  it('titleRef reaches the section heading', () => {
    const titleRef = createRef();
    const { node, unmount } = mount(<Section title="T" titleRef={titleRef} />);
    expect(titleRef.current).toBe(node.children[0]);
    unmount();
  });
});

describe('library Body', () => {
  it('renders p.sc-body', () => {
    const { node, unmount } = mount(<Body>Words</Body>);
    expect(node.tagName).toBe('P');
    expect(node.className).toBe('sc-body');
    expect(node.textContent).toBe('Words');
    unmount();
  });

  it('quiet adds sc-body--quiet', () => {
    const { node, unmount } = mount(<Body quiet>Words</Body>);
    expect(node.className).toBe('sc-body sc-body--quiet');
    unmount();
  });

  it('className and style do not reach it', () => {
    const { node, unmount } = mount(<Body className="mine" style={{ color: 'red' }}>Words</Body>);
    expect(node.className).toBe('sc-body');
    expect(node.hasAttribute('style')).toBe(false);
    unmount();
  });
});
