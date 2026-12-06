// @vitest-environment jsdom
//
// The library Bar button (Phase 15, sketch 018 decision 41, COMP-01, D-04, T-15-10, T-15-11): one raw
// button that is always an explicit Tab stop, owns its look (no className, style or disabled from a caller
// reaches it), carries the update icon before the caller's words, and drops the caller's onClick while
// busy. jsdom, mounted through React's real render cycle, like Button.test.jsx.
import { describe, it, expect, vi } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { BarButton } from './BarButton.jsx';

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  return {
    node: container.firstElementChild,
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe('library BarButton', () => {
  it('renders one button with class "sc-ring sc-barbtn", type "button" and tabindex "0"', () => {
    const { node, unmount } = mount(<BarButton icon="update">Update</BarButton>);
    expect(node.tagName).toBe('BUTTON');
    expect(node.className).toBe('sc-ring sc-barbtn');
    expect(node.getAttribute('type')).toBe('button');
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('keeps tabindex "0" when a caller passes tabIndex={-1}, and type "button" when a caller passes type="submit"', () => {
    const { node, unmount } = mount(<BarButton icon="update" tabIndex={-1} type="submit">Update</BarButton>);
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.getAttribute('type')).toBe('submit');
    unmount();
  });

  it('draws the update icon (svg.sc-barbtn__icon, 24 viewBox, 1.5 stroke, no fill, aria-hidden) before the words', () => {
    const { node, unmount } = mount(<BarButton icon="update">Update</BarButton>);
    const icon = node.firstElementChild;
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon.getAttribute('class')).toBe('sc-barbtn__icon');
    expect(icon.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(icon.getAttribute('fill')).toBe('none');
    expect(icon.getAttribute('stroke')).toBe('currentColor');
    expect(icon.getAttribute('stroke-width')).toBe('1.5');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect([...icon.querySelectorAll('path')].map((path) => path.getAttribute('d'))).toEqual([
      'M19 12a7 7 0 1 1-2.05-4.95',
      'M17 3.3v3.75h-3.75',
    ]);
    expect(node.textContent).toBe('Update');
    expect(icon.nextSibling.textContent).toBe('Update');
    unmount();
  });

  it('calls the caller onClick on a click', () => {
    const onClick = vi.fn();
    const { node, unmount } = mount(<BarButton icon="update" onClick={onClick}>Update</BarButton>);
    act(() => node.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('busy sets aria-busy and data-busy, keeps the caller label, and a click calls nothing', () => {
    const onClick = vi.fn();
    const { node, unmount } = mount(<BarButton icon="update" busy onClick={onClick}>Updating</BarButton>);
    expect(node.getAttribute('aria-busy')).toBe('true');
    expect(node.hasAttribute('data-busy')).toBe(true);
    expect(node.textContent).toBe('Updating');
    act(() => node.click());
    expect(onClick).not.toHaveBeenCalled();
    unmount();
  });

  it('not busy carries neither aria-busy nor data-busy', () => {
    const { node, unmount } = mount(<BarButton icon="update">Update</BarButton>);
    expect(node.hasAttribute('aria-busy')).toBe(false);
    expect(node.hasAttribute('data-busy')).toBe(false);
    unmount();
  });

  it('never applies a caller className, style or disabled (D-04, D-07)', () => {
    const { node, unmount } = mount(
      <BarButton icon="update" className="mine" style={{ color: 'red' }} disabled>Update</BarButton>,
    );
    expect(node.className).toBe('sc-ring sc-barbtn');
    expect(node.hasAttribute('style')).toBe(false);
    expect(node.hasAttribute('disabled')).toBe(false);
    unmount();
  });

  it('a data-state passed by a /components specimen reaches the element', () => {
    const { node, unmount } = mount(<BarButton icon="update" data-state="hover">Update</BarButton>);
    expect(node.getAttribute('data-state')).toBe('hover');
    unmount();
  });

  it('an icon name that is not in the library throws', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => mount(<BarButton icon="nope">Update</BarButton>)).toThrow(/unknown icon "nope"/);
    error.mockRestore();
  });

  it('a ref reaches the native button', () => {
    const ref = createRef();
    const { node, unmount } = mount(<BarButton ref={ref} icon="update">Update</BarButton>);
    expect(ref.current).toBe(node);
    unmount();
  });
});
