// @vitest-environment jsdom
//
// The library Button (Phase 13, COMP-01, D-04, D-05, T-13-25): one raw button that is always an
// explicit Tab stop, owns its look (no className, style or disabled from a caller reaches it), and
// drops the caller's onClick while busy. jsdom, mounted through React's real render cycle, like
// controls.test.jsx.
import { describe, it, expect, vi } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from './Button.jsx';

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

describe('library Button', () => {
  it('renders one button with type "button" and tabindex "0"', () => {
    const { node, unmount } = mount(<Button>Send now</Button>);
    expect(node.tagName).toBe('BUTTON');
    expect(node.getAttribute('type')).toBe('button');
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.textContent).toBe('Send now');
    unmount();
  });

  it('keeps tabindex "0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(<Button tabIndex={-1}>Go</Button>);
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('is filled by default and carries the shared ring class', () => {
    const { node, unmount } = mount(<Button>Go</Button>);
    expect(node.className).toBe('sc-ring sc-btn');
    expect(node.classList.contains('sc-btn--outline')).toBe(false);
    unmount();
  });

  it('variant "outline" adds sc-btn--outline and keeps the ring class', () => {
    const { node, unmount } = mount(<Button variant="outline">Cancel</Button>);
    expect(node.className).toBe('sc-ring sc-btn sc-btn--outline');
    unmount();
  });

  it('busy sets aria-busy and data-busy and keeps the caller label as the text', () => {
    const { node, unmount } = mount(<Button busy>Sending</Button>);
    expect(node.getAttribute('aria-busy')).toBe('true');
    expect(node.hasAttribute('data-busy')).toBe(true);
    expect(node.textContent).toBe('Sending');
    unmount();
  });

  it('not busy carries neither aria-busy nor data-busy', () => {
    const { node, unmount } = mount(<Button>Send now</Button>);
    expect(node.hasAttribute('aria-busy')).toBe(false);
    expect(node.hasAttribute('data-busy')).toBe(false);
    unmount();
  });

  it('variant "word" is one button, type "button", tabindex "0", drawn as the Standalone link (sc-link sc-link--word, no sc-btn)', () => {
    const { node, unmount } = mount(<Button variant="word">Clear</Button>);
    expect(node.tagName).toBe('BUTTON');
    expect(node.getAttribute('type')).toBe('button');
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.className).toBe('sc-ring sc-link sc-link--word');
    expect(node.classList.contains('sc-btn')).toBe(false);
    expect(node.textContent).toBe('Clear');
    unmount();
  });

  it('the word drops className, style and disabled, and passes data-state and data-live through', () => {
    const { node, unmount } = mount(
      <Button variant="word" className="mine" style={{ color: 'red' }} disabled data-state="focus" data-live="word-clear">
        Clear
      </Button>,
    );
    expect(node.className).toBe('sc-ring sc-link sc-link--word');
    expect(node.hasAttribute('style')).toBe(false);
    expect(node.hasAttribute('disabled')).toBe(false);
    expect(node.getAttribute('data-state')).toBe('focus');
    expect(node.getAttribute('data-live')).toBe('word-clear');
    unmount();
  });

  it('a click on a busy Button calls no onClick; the same Button not busy calls it once', () => {
    const onClick = vi.fn();
    const busy = mount(<Button busy onClick={onClick}>Sending</Button>);
    act(() => busy.node.click());
    expect(onClick).not.toHaveBeenCalled();
    busy.unmount();

    const idle = mount(<Button onClick={onClick}>Send now</Button>);
    act(() => idle.node.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    idle.unmount();
  });

  it('a className, style or disabled the caller passes does not reach the element', () => {
    const { node, unmount } = mount(
      <Button className="mine" style={{ color: 'red' }} disabled>
        Go
      </Button>,
    );
    expect(node.className).toBe('sc-ring sc-btn');
    expect(node.hasAttribute('style')).toBe(false);
    expect(node.hasAttribute('disabled')).toBe(false);
    expect(node.disabled).toBe(false);
    unmount();
  });

  it('passes data-state and data-live through and hands a ref the button element', () => {
    const ref = createRef();
    const { node, unmount } = mount(
      <Button ref={ref} data-state="hover" data-live="btn-filled">
        Go
      </Button>,
    );
    expect(node.getAttribute('data-state')).toBe('hover');
    expect(node.getAttribute('data-live')).toBe('btn-filled');
    expect(ref.current).toBe(node);
    unmount();
  });
});
