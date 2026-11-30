// @vitest-environment jsdom
//
// The library TextLink (Phase 13, COMP-01, D-07, A4): the link that goes somewhere, in three variants
// and two looks. A react-router Link that is always an explicit Tab stop, owns its look (no className
// or style from a caller reaches it), and when it is the page you are on renders a span, not an anchor
// (CONTRACT section 3). jsdom, mounted through React's real render cycle inside a MemoryRouter.
import { describe, it, expect } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { TextLink } from './TextLink.jsx';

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

describe('library TextLink', () => {
  it('renders an anchor with the destination as its href, tabindex "0", data-look "app" and the link classes', () => {
    const { node, unmount } = mount(<TextLink to="/components">Privacy and network policy</TextLink>);
    expect(node.tagName).toBe('A');
    expect(node.getAttribute('href')).toBe('/components');
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.getAttribute('data-look')).toBe('app');
    expect(node.className).toBe('sc-ring sc-link');
    expect(node.textContent).toBe('Privacy and network policy');
    unmount();
  });

  it('keeps tabindex "0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(
      <TextLink to="/components" tabIndex={-1}>
        Go
      </TextLink>,
    );
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('variant "inline" adds sc-link--inline', () => {
    const { node, unmount } = mount(
      <TextLink to="/components" variant="inline">
        Privacy and network policy
      </TextLink>,
    );
    expect(node.className).toBe('sc-ring sc-link sc-link--inline');
    unmount();
  });

  it('variant "back" adds sc-link--back with an aria-hidden chevron svg before a span holding the words', () => {
    const { node, unmount } = mount(
      <TextLink to="/components" variant="back">
        This device
      </TextLink>,
    );
    expect(node.className).toBe('sc-ring sc-link sc-link--back');
    expect(node.children).toHaveLength(2);
    const [svg, span] = node.children;
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('class')).toBe('sc-back');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('path').getAttribute('d')).toBe('M14.5 6l-6 6 6 6');
    expect(span.tagName).toBe('SPAN');
    expect(span.textContent).toBe('This device');
    unmount();
  });

  it('look "sheet" sets data-look "sheet"', () => {
    const { node, unmount } = mount(
      <TextLink to="/components" look="sheet">
        Back to the recipe list
      </TextLink>,
    );
    expect(node.getAttribute('data-look')).toBe('sheet');
    unmount();
  });

  it('an unknown variant or look is a caller bug and throws', () => {
    const quiet = (fn) => {
      const original = console.error;
      console.error = () => {};
      try {
        return fn();
      } finally {
        console.error = original;
      }
    };
    expect(() => quiet(() => mount(<TextLink to="/components" variant="loud">Go</TextLink>))).toThrow(/variant/);
    expect(() => quiet(() => mount(<TextLink to="/components" look="paper">Go</TextLink>))).toThrow(/look/);
  });

  it('current renders a span with aria-current "page", the sc-link class and no tabindex, never an anchor', () => {
    const { node, unmount } = mount(
      <TextLink to="/components" current>
        Privacy and network policy
      </TextLink>,
    );
    expect(node.tagName).toBe('SPAN');
    expect(node.getAttribute('aria-current')).toBe('page');
    expect(node.hasAttribute('tabindex')).toBe(false);
    expect(node.hasAttribute('href')).toBe(false);
    expect(node.className).toBe('sc-link');
    expect(node.getAttribute('data-look')).toBe('app');
    expect(node.textContent).toBe('Privacy and network policy');
    unmount();
  });

  it('current in the Sheet look keeps its look on the span', () => {
    const { node, unmount } = mount(
      <TextLink to="/components" look="sheet" current>
        Back to the recipe list
      </TextLink>,
    );
    expect(node.tagName).toBe('SPAN');
    expect(node.getAttribute('data-look')).toBe('sheet');
    expect(node.getAttribute('aria-current')).toBe('page');
    unmount();
  });

  it('a className or style the caller passes does not reach the element, current or not', () => {
    const link = mount(
      <TextLink to="/components" className="mine" style={{ color: 'red' }}>
        Go
      </TextLink>,
    );
    expect(link.node.className).toBe('sc-ring sc-link');
    expect(link.node.hasAttribute('style')).toBe(false);
    link.unmount();
    const current = mount(
      <TextLink to="/components" current className="mine" style={{ color: 'red' }}>
        Go
      </TextLink>,
    );
    expect(current.node.className).toBe('sc-link');
    expect(current.node.hasAttribute('style')).toBe(false);
    current.unmount();
  });

  it('passes data-state and data-live through and hands a ref the anchor', () => {
    const ref = createRef();
    const { node, unmount } = mount(
      <TextLink ref={ref} to="/components" data-state="hover" data-live="link-standalone">
        Go
      </TextLink>,
    );
    expect(node.getAttribute('data-state')).toBe('hover');
    expect(node.getAttribute('data-live')).toBe('link-standalone');
    expect(ref.current).toBe(node);
    unmount();
  });
});
