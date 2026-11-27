// @vitest-environment jsdom
//
// The four shared controls (D-19): Button, Checkbox, Radio and Select each
// render one native element that is always an explicit Tab stop, whatever a
// caller passes. Select also renders the hidden stop its iPad Tab fix moves
// focus to (bug-p12-tab-stuck-on-style-menu). jsdom, mounted through React's
// real render cycle, like useFold.reset.test.jsx.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from './Button.jsx';
import { Checkbox } from './Checkbox.jsx';
import { Radio } from './Radio.jsx';
import { Select } from './Select.jsx';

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

describe('Button', () => {
  it('renders one button with tabindex="0" and type="button" by default', () => {
    const { node, unmount } = mount(<Button>Go</Button>);
    expect(node.tagName).toBe('BUTTON');
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.getAttribute('type')).toBe('button');
    expect(node.textContent).toBe('Go');
    unmount();
  });

  it('keeps tabindex="0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(<Button tabIndex={-1}>Go</Button>);
    expect(node.outerHTML).toContain('tabindex="0"');
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('honours type="submit"', () => {
    const { node, unmount } = mount(<Button type="submit">Go</Button>);
    expect(node.getAttribute('type')).toBe('submit');
    unmount();
  });

  it('passes disabled, className, aria-label and aria-pressed through', () => {
    const { node, unmount } = mount(
      <Button disabled className="notebook-action" aria-label="Clear Body" aria-pressed="true">
        Clear
      </Button>,
    );
    expect(node.disabled).toBe(true);
    expect(node.className).toBe('notebook-action');
    expect(node.getAttribute('aria-label')).toBe('Clear Body');
    expect(node.getAttribute('aria-pressed')).toBe('true');
    unmount();
  });

  it('hands an object ref to the native button', () => {
    const ref = createRef();
    const { node, unmount } = mount(<Button ref={ref}>Go</Button>);
    expect(ref.current).toBe(node);
    unmount();
  });

  it('calls onClick', () => {
    let clicks = 0;
    const { node, unmount } = mount(<Button onClick={() => (clicks += 1)}>Go</Button>);
    act(() => node.click());
    expect(clicks).toBe(1);
    unmount();
  });
});

describe('Checkbox', () => {
  it('renders one checkbox input with tabindex="0"', () => {
    const { node, unmount } = mount(<Checkbox checked={false} onChange={() => {}} />);
    expect(node.tagName).toBe('INPUT');
    expect(node.getAttribute('type')).toBe('checkbox');
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('keeps tabindex="0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(<Checkbox tabIndex={-1} checked={false} onChange={() => {}} />);
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('passes checked, disabled, name, value and aria-label through', () => {
    const { node, unmount } = mount(
      <Checkbox checked disabled name="uses" value="a" aria-label="Uses a" onChange={() => {}} />,
    );
    expect(node.checked).toBe(true);
    expect(node.disabled).toBe(true);
    expect(node.getAttribute('name')).toBe('uses');
    expect(node.getAttribute('value')).toBe('a');
    expect(node.getAttribute('aria-label')).toBe('Uses a');
    unmount();
  });

  it('hands an object ref to the native input', () => {
    const ref = createRef();
    const { node, unmount } = mount(<Checkbox ref={ref} checked={false} onChange={() => {}} />);
    expect(ref.current).toBe(node);
    unmount();
  });
});

describe('Radio', () => {
  it('renders one radio input with tabindex="0"', () => {
    const { node, unmount } = mount(<Radio name="g" value="a" checked={false} onChange={() => {}} />);
    expect(node.tagName).toBe('INPUT');
    expect(node.getAttribute('type')).toBe('radio');
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('keeps tabindex="0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(<Radio tabIndex={-1} name="g" value="a" checked={false} onChange={() => {}} />);
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('passes checked, disabled, name, value and aria-label through', () => {
    const { node, unmount } = mount(
      <Radio checked disabled name="g" value="b" aria-label="Pick b" onChange={() => {}} />,
    );
    expect(node.checked).toBe(true);
    expect(node.disabled).toBe(true);
    expect(node.getAttribute('name')).toBe('g');
    expect(node.getAttribute('value')).toBe('b');
    expect(node.getAttribute('aria-label')).toBe('Pick b');
    unmount();
  });

  it('hands an object ref and a callback ref to the native input', () => {
    const ref = createRef();
    const first = mount(<Radio ref={ref} name="g" value="a" checked={false} onChange={() => {}} />);
    expect(ref.current).toBe(first.node);
    first.unmount();

    let seen = null;
    const second = mount(
      <Radio ref={(el) => (seen = el)} name="g" value="a" checked={false} onChange={() => {}} />,
    );
    expect(seen).toBe(second.node);
    second.unmount();
  });
});

// The signature of Mark's iPad as the device log recorded it (2026-11-27): a
// Mac user agent and five touch points.
const IPAD_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15';

function actAsIpad() {
  Object.defineProperty(navigator, 'userAgent', { value: IPAD_USER_AGENT, configurable: true });
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
}

// Stands in for the :open pseudo-class, which jsdom does not know.
function stubListOpen(select) {
  const state = { open: false };
  select.matches = (selector) => (selector === ':open' ? state.open : Element.prototype.matches.call(select, selector));
  return state;
}

function change(select, value) {
  act(() => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function menu(props = {}) {
  return (
    <Select aria-label="Style" value="" onChange={() => {}} {...props}>
      <option value="">No style</option>
      <option value="custard">Custard</option>
    </Select>
  );
}

describe('Select', () => {
  afterEach(() => {
    delete navigator.userAgent;
    delete navigator.maxTouchPoints;
    vi.useRealTimers();
  });

  it('renders one select with tabindex="0", then a hidden stop that is no Tab stop and no reader stop', () => {
    const { node, unmount } = mount(menu());
    expect(node.tagName).toBe('SELECT');
    expect(node.getAttribute('tabindex')).toBe('0');
    expect(node.options).toHaveLength(2);
    const stop = node.nextElementSibling;
    expect(stop.tagName).toBe('SPAN');
    expect(stop.getAttribute('tabindex')).toBe('-1');
    expect(stop.getAttribute('aria-hidden')).toBe('true');
    expect(stop.className).toBe('visually-hidden select-stop');
    expect(stop.textContent).toBe('');
    expect(stop.nextElementSibling).toBe(null);
    unmount();
  });

  it('keeps tabindex="0" when a caller passes tabIndex={-1}', () => {
    const { node, unmount } = mount(menu({ tabIndex: -1 }));
    expect(node.getAttribute('tabindex')).toBe('0');
    unmount();
  });

  it('passes className, aria-label, value and disabled through', () => {
    const { node, unmount } = mount(menu({ className: 'ink-field mk-menu', value: 'custard', disabled: true }));
    expect(node.className).toBe('ink-field mk-menu');
    expect(node.getAttribute('aria-label')).toBe('Style');
    expect(node.value).toBe('custard');
    expect(node.disabled).toBe(true);
    unmount();
  });

  it('off the iPad, a change calls onChange and focus stays on the select', () => {
    const seen = [];
    const { node, unmount } = mount(menu({ onChange: (event) => seen.push(event.target.value) }));
    act(() => node.focus());
    change(node, 'custard');
    expect(seen).toEqual(['custard']);
    expect(document.activeElement).toBe(node);
    unmount();
  });

  it('off the iPad, the list closing moves nothing', () => {
    vi.useFakeTimers();
    const { node, unmount } = mount(menu());
    const list = stubListOpen(node);
    act(() => node.focus());
    list.open = true;
    act(() => vi.advanceTimersByTime(200));
    list.open = false;
    act(() => vi.advanceTimersByTime(200));
    expect(document.activeElement).toBe(node);
    unmount();
  });

  it('on the iPad, a pick calls onChange and moves focus to the stop right after the select', () => {
    actAsIpad();
    const seen = [];
    const { node, unmount } = mount(menu({ onChange: (event) => seen.push(event.target.value) }));
    act(() => node.focus());
    change(node, 'custard');
    expect(seen).toEqual(['custard']);
    expect(document.activeElement).toBe(node.nextElementSibling);
    unmount();
  });

  it('on the iPad, the list closing without a pick moves focus to the stop, and not before it closes', () => {
    actAsIpad();
    vi.useFakeTimers();
    const { node, unmount } = mount(menu());
    const list = stubListOpen(node);
    act(() => node.focus());
    act(() => vi.advanceTimersByTime(200));
    expect(document.activeElement).toBe(node);
    list.open = true;
    act(() => vi.advanceTimersByTime(200));
    expect(document.activeElement).toBe(node);
    list.open = false;
    act(() => vi.advanceTimersByTime(100));
    expect(document.activeElement).toBe(node.nextElementSibling);
    unmount();
  });

  it('on the iPad, a change while focus is elsewhere does not take focus', () => {
    actAsIpad();
    const elsewhere = document.createElement('textarea');
    document.body.appendChild(elsewhere);
    const { node, unmount } = mount(menu());
    elsewhere.focus();
    change(node, 'custard');
    expect(document.activeElement).toBe(elsewhere);
    unmount();
    elsewhere.remove();
  });

  it('a Mac (its user agent, no touch points) is not the iPad: focus stays on the select after a change', () => {
    Object.defineProperty(navigator, 'userAgent', { value: IPAD_USER_AGENT, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, configurable: true });
    const { node, unmount } = mount(menu());
    act(() => node.focus());
    change(node, 'custard');
    expect(document.activeElement).toBe(node);
    unmount();
  });

  it('Shift+Tab on the stop takes the select out of the Tab order for that key only; Tab leaves it in', () => {
    vi.useFakeTimers();
    const { node, unmount } = mount(menu());
    const stop = node.nextElementSibling;
    act(() => {
      stop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    });
    expect(node.tabIndex).toBe(0);
    act(() => {
      stop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
    });
    expect(node.tabIndex).toBe(-1);
    act(() => vi.advanceTimersByTime(0));
    expect(node.tabIndex).toBe(0);
    unmount();
  });

  it('stops checking the list once the select loses focus or unmounts', () => {
    actAsIpad();
    vi.useFakeTimers();
    const intervals = vi.spyOn(globalThis, 'setInterval');
    const cleared = vi.spyOn(globalThis, 'clearInterval');
    const { node, unmount } = mount(menu());
    act(() => node.focus());
    expect(intervals).toHaveBeenCalledTimes(1);
    const first = intervals.mock.results[0].value;
    act(() => node.blur());
    expect(cleared).toHaveBeenCalledWith(first);
    act(() => node.focus());
    expect(intervals).toHaveBeenCalledTimes(2);
    const second = intervals.mock.results[1].value;
    unmount();
    expect(cleared).toHaveBeenLastCalledWith(second);
    intervals.mockRestore();
    cleared.mockRestore();
  });
});
