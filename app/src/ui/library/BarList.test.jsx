// @vitest-environment jsdom
//
// The library Bar list (Phase 16, sketch 018 decision 45, COMP-01, D-09, review K14 and N8): the markup the
// board draws, and how it opens, walks and closes. jsdom, mounted through React's real render cycle. The
// piece is controlled, so most tests hold `open` and read what onOpenChange was told; the "kept open" tests
// pair it with a caller that holds the state, as a page does.
import { describe, it, expect, vi } from 'vitest';
import { act, createRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { BarList } from './BarList.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Mounts the element beside a plain button outside the Bar list, which a focus can move to.
function mount(element, path = '/') {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const outside = document.createElement('button');
  outside.textContent = 'Outside';
  document.body.appendChild(outside);
  const root = createRoot(container);
  act(() => {
    root.render(<MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>);
  });
  return {
    container,
    outside,
    tools: () => container.querySelector('.sc-barbtn'),
    list: () => container.querySelector('ul'),
    row: (words) => [...container.querySelectorAll('.sc-baritem')].find((node) => node.textContent === words),
    unmount() {
      act(() => root.unmount());
      container.remove();
      outside.remove();
    },
  };
}

const rows = (onImport, onExport, searchCurrent = false) => [
  { icon: 'search', words: 'Search', to: '/search', current: searchCurrent },
  { icon: 'import', words: 'Import', onPress: onImport },
  { icon: 'export', words: 'Export', onPress: onExport },
];

const bar = (props) => <BarList icon="tools" label="Tools" rows={rows()} open onOpenChange={() => {}} {...props} />;

function focus(node) {
  act(() => node.focus());
}

function press(node, key) {
  act(() => {
    node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
}

function pointerDownOn(node) {
  act(() => {
    node.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
  });
}

// What a press can land on and leave focus with (the piece's own FOCUSABLE).
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

// A whole press on a node, in the order measured in WebKit and Chrome at 1024 (261214-dy6). Mouse: pointerdown,
// mousedown, the browser's own focus step, pointerup, mouseup, click. Touch: pointerdown, pointerup, mousedown,
// the focus step, mouseup, click. The focus step is what jsdom lacks: it focuses the pressed element if there is
// a focusable one at or above it, and otherwise leaves focus on the body.
function wholePress(node, input = 'mouse') {
  const fire = (type, Event_ = MouseEvent) =>
    act(() => {
      node.dispatchEvent(new Event_(type, { bubbles: true, cancelable: true }));
    });
  const focusStep = () =>
    act(() => {
      const target = node.closest?.(FOCUSABLE);
      if (target) target.focus();
      else document.activeElement?.blur();
    });
  fire('pointerdown');
  if (input === 'touch') {
    fire('pointerup');
    fire('mousedown');
  } else {
    fire('mousedown');
  }
  focusStep();
  if (input !== 'touch') fire('pointerup');
  fire('mouseup');
  fire('click');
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

// A caller that holds the open state, as a page does.
function Held({ onOpenChange, onImport, onExport, searchCurrent }) {
  const [open, setOpen] = useState(true);
  return (
    <BarList
      icon="tools"
      label="Tools"
      rows={rows(onImport, onExport, searchCurrent)}
      open={open}
      onOpenChange={(next) => {
        onOpenChange?.(next);
        setOpen(next);
      }}
    />
  );
}

describe('library BarList markup', () => {
  it('closed: the Tools button says aria-expanded false, carries no aria-controls, and no list is in the markup', () => {
    const m = mount(bar({ open: false }));
    expect(m.container.querySelector('div.sc-barlist')).not.toBeNull();
    expect(m.tools().getAttribute('aria-expanded')).toBe('false');
    expect(m.tools().hasAttribute('aria-controls')).toBe(false);
    expect(m.list()).toBeNull();
    expect(m.container.querySelectorAll('.sc-baritem')).toHaveLength(0);
    m.unmount();
  });

  it('open: aria-controls on Tools names the list id, and the list is ul.sc-barlist__list role list with three rows', () => {
    const m = mount(bar());
    expect(m.tools().getAttribute('aria-expanded')).toBe('true');
    const list = m.list();
    expect(list.className).toBe('sc-barlist__list');
    expect(list.getAttribute('role')).toBe('list');
    expect(list.id).not.toBe('');
    expect(m.tools().getAttribute('aria-controls')).toBe(list.id);
    expect([...list.children].map((li) => li.tagName)).toEqual(['LI', 'LI', 'LI']);
    expect([...list.querySelectorAll('.sc-baritem')].map((node) => node.textContent)).toEqual(['Search', 'Import', 'Export']);
    m.unmount();
  });

  it('Search is a link and Import and Export are buttons, each an explicit Tab stop with class "sc-ring sc-baritem" in that order', () => {
    const m = mount(bar());
    const items = [...m.container.querySelectorAll('.sc-baritem')];
    expect(items.map((node) => node.tagName)).toEqual(['A', 'BUTTON', 'BUTTON']);
    expect(items[0].getAttribute('href')).toBe('/search');
    for (const node of items) {
      expect(node.className).toBe('sc-ring sc-baritem');
      expect(node.getAttribute('tabindex')).toBe('0');
    }
    expect(items[1].getAttribute('type')).toBe('button');
    // The DOM order is the Tab order: Tools, then the list.
    const order = [...m.container.querySelectorAll('a, button')];
    expect(order[0]).toBe(m.tools());
    expect(order.slice(1)).toEqual(items);
    m.unmount();
  });

  it('draws the row icons as plain svg (24 viewBox, 1.5 stroke, no fill, aria-hidden) before the words', () => {
    const m = mount(bar());
    for (const node of m.container.querySelectorAll('.sc-baritem')) {
      const svg = node.firstElementChild;
      expect(svg.tagName.toLowerCase()).toBe('svg');
      expect(svg.getAttribute('class')).toBeNull();
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('fill')).toBe('none');
      expect(svg.getAttribute('stroke-width')).toBe('1.5');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    }
    m.unmount();
  });

  it('a current row is a link with aria-current page; no other row and not Tools carries it', () => {
    const m = mount(bar({ rows: [{ icon: 'search', words: 'Search', to: '/search', current: true }, ...rows().slice(1)] }));
    expect(m.row('Search').getAttribute('aria-current')).toBe('page');
    expect(m.container.querySelectorAll('[aria-current]')).toHaveLength(1);
    m.unmount();
  });

  it('an unknown row icon is a caller bug and throws', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => mount(bar({ rows: [{ icon: 'nope', words: 'X', onPress: () => {} }] }))).toThrow(/unknown row icon/);
    quiet.mockRestore();
  });

  it('keeps no caller className or style; data-state and a ref reach the Tools button, not the wrapper', () => {
    const ref = createRef();
    const m = mount(bar({ open: false, className: 'x', style: { color: 'red' }, 'data-state': 'hover', ref }));
    const wrapper = m.container.querySelector('div.sc-barlist');
    expect(wrapper.attributes).toHaveLength(1);
    expect(wrapper.className).toBe('sc-barlist');
    expect(m.tools().getAttribute('data-state')).toBe('hover');
    expect(m.tools().className).toBe('sc-ring sc-barbtn');
    expect(m.tools().hasAttribute('style')).toBe(false);
    m.unmount();
  });

  it('a ref passed to BarList is the Tools button element (review N8)', () => {
    const ref = createRef();
    const m = mount(bar({ ref }));
    expect(ref.current).toBe(m.tools());
    expect(ref.current.tagName).toBe('BUTTON');
    m.unmount();
  });
});

describe('library BarList opening and closing', () => {
  it('pressing Tools while closed calls onOpenChange(true) and focus stays on Tools', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ open: false, onOpenChange }));
    focus(m.tools());
    act(() => m.tools().click());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });

  it('pressing Tools while open calls onOpenChange(false)', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    act(() => m.tools().click());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    m.unmount();
  });

  it('Escape with focus on Tools closes it, focus on Tools, and the bubble phase at document sees nothing (review K14)', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    const seen = countEscapesAtDocument();
    focus(m.tools());
    press(m.tools(), 'Escape');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(document.activeElement).toBe(m.tools());
    expect(seen.count()).toBe(0);
    seen.stop();
    m.unmount();
  });

  it('Escape with focus on a row closes it, puts focus on Tools, and the bubble phase at document sees nothing (review K14)', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    const seen = countEscapesAtDocument();
    focus(m.row('Import'));
    press(m.row('Import'), 'Escape');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(document.activeElement).toBe(m.tools());
    expect(seen.count()).toBe(0);
    seen.stop();
    m.unmount();
  });

  it('Escape with focus elsewhere does nothing and reaches the document listener', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    const seen = countEscapesAtDocument();
    focus(m.outside);
    press(m.outside, 'Escape');
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(seen.count()).toBe(1);
    expect(document.activeElement).toBe(m.outside);
    seen.stop();
    m.unmount();
  });

  it('closed, Escape is not watched: it reaches the document listener and calls nothing', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ open: false, onOpenChange }));
    const seen = countEscapesAtDocument();
    focus(m.tools());
    press(m.tools(), 'Escape');
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(seen.count()).toBe(1);
    seen.stop();
    m.unmount();
  });

  it('Tab out: focus moving from Export to an element outside closes it', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    focus(m.row('Export'));
    focus(m.outside);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    m.unmount();
  });

  it('Shift+Tab from Tools closes it: focus moving from Tools to an element outside', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    focus(m.tools());
    focus(m.outside);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    m.unmount();
  });

  it('focus moving inside the component keeps it open: Tools to Search, Search back to Tools (Shift+Tab), Search to Import', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    focus(m.tools());
    focus(m.row('Search'));
    focus(m.tools());
    focus(m.row('Search'));
    focus(m.row('Import'));
    expect(onOpenChange).not.toHaveBeenCalled();
    m.unmount();
  });

  it('a focusout whose relatedTarget is null does not close it: a WebKit tap on a button blurs with none', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    focus(m.row('Import'));
    act(() => {
      m.row('Import').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    });
    expect(onOpenChange).not.toHaveBeenCalled();
    m.unmount();
  });

  it('a pointerdown outside closes it; one inside does not', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    pointerDownOn(m.row('Import'));
    pointerDownOn(m.tools());
    expect(onOpenChange).not.toHaveBeenCalled();
    pointerDownOn(m.outside);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    m.unmount();
  });

  it('a tap outside on nothing focusable moves focus from the list to Tools', () => {
    const m = mount(bar());
    focus(m.row('Export'));
    pointerDownOn(document.body);
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });

  it('a tap outside on something focusable leaves focus to that element', () => {
    const m = mount(bar());
    focus(m.row('Export'));
    pointerDownOn(m.outside);
    expect(document.activeElement).not.toBe(m.tools());
    m.unmount();
  });

  it('a tap outside with focus elsewhere does not move focus to Tools', () => {
    const m = mount(bar());
    focus(m.outside);
    pointerDownOn(document.body);
    expect(document.activeElement).toBe(m.outside);
    m.unmount();
  });

  it('removes its document listeners when it closes and when it unmounts', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const m = mount(bar());
    const mine = added.mock.calls.filter(([type]) => type === 'keydown' || type === 'pointerdown');
    expect(mine.length).toBeGreaterThan(0);
    m.unmount();
    for (const [type, listener] of mine) expect(removed.mock.calls.some(([t, l]) => t === type && l === listener)).toBe(true);
    added.mockRestore();
    removed.mockRestore();
  });

  it('closed, it attaches no document listener', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const m = mount(bar({ open: false }));
    expect(added.mock.calls.filter(([type]) => type === 'keydown' || type === 'pointerdown')).toEqual([]);
    added.mockRestore();
    m.unmount();
  });
});

describe('library BarList a whole press outside (16-UI-REVIEW finding 3)', () => {
  for (const input of ['mouse', 'touch']) {
    it(`${input}: a press on nothing focusable, with focus on Tools, closes the list and leaves focus on Tools`, () => {
      const m = mount(<Held />);
      focus(m.tools());
      wholePress(document.body, input);
      expect(m.list()).toBeNull();
      expect(document.activeElement).toBe(m.tools());
      m.unmount();
    });

    it(`${input}: the same press with focus on the Export row leaves focus on Tools`, () => {
      const m = mount(<Held />);
      focus(m.row('Export'));
      wholePress(document.body, input);
      expect(m.list()).toBeNull();
      expect(document.activeElement).toBe(m.tools());
      m.unmount();
    });

    it(`${input}: a press on an outside control leaves focus on that control and closes the list`, () => {
      const m = mount(<Held />);
      focus(m.row('Export'));
      wholePress(m.outside, input);
      expect(m.list()).toBeNull();
      expect(document.activeElement).toBe(m.outside);
      m.unmount();
    });

    it(`${input}: with focus outside the piece, a press on nothing focusable leaves focus on nothing`, () => {
      const m = mount(<Held />);
      focus(m.outside);
      wholePress(document.body, input);
      expect(document.activeElement).toBe(document.body);
      m.unmount();
    });

    it(`${input}: the restore is one shot: after it, a press on nothing focusable does not move focus to Tools`, () => {
      const m = mount(<Held />);
      focus(m.tools());
      wholePress(document.body, input);
      focus(m.tools());
      wholePress(document.body, input);
      expect(document.activeElement).toBe(document.body);
      m.unmount();
    });
  }

  it('a press that begins outside on nothing and ends as a scroll leaves focus on Tools and nothing waiting', () => {
    const m = mount(<Held />);
    focus(m.tools());
    pointerDownOn(document.body);
    act(() => {
      document.body.dispatchEvent(new Event('pointercancel', { bubbles: true }));
    });
    expect(document.activeElement).toBe(m.tools());
    act(() => m.tools().blur());
    act(() => {
      document.body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    });
    expect(document.activeElement).toBe(document.body);
    m.unmount();
  });

  it('a new press drops a restore that is waiting', () => {
    const m = mount(<Held />);
    focus(m.tools());
    pointerDownOn(document.body);
    // No mouseup came. The next press starts afresh, with focus outside the piece and on nothing focusable,
    // and its own mouseup must not pull focus to Tools.
    focus(m.outside);
    wholePress(document.body);
    expect(document.activeElement).toBe(document.body);
    m.unmount();
  });

  it('unmounting while a restore waits removes every document listener it added', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const m = mount(<Held />);
    focus(m.tools());
    pointerDownOn(document.body);
    const mine = added.mock.calls.filter(([type]) => type === 'mouseup' || type === 'pointercancel');
    m.unmount();
    for (const [type, listener] of mine) expect(removed.mock.calls.some(([t, l]) => t === type && l === listener)).toBe(true);
    added.mockRestore();
    removed.mockRestore();
  });
});

describe('library BarList choosing a row', () => {
  it('choosing Search closes it', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    act(() => m.row('Search').click());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    m.unmount();
  });

  it('held by a caller at /search, with Search the current page: choosing Search closes the list and leaves focus on Tools (audit probe 37)', () => {
    const m = mount(<Held searchCurrent />, '/search');
    focus(m.row('Search'));
    act(() => m.row('Search').click());
    expect(m.list()).toBeNull();
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });

  it('held by a caller at /, with Search not current: choosing Search closes the list and does not move focus to Tools', () => {
    const m = mount(<Held />, '/');
    focus(m.row('Search'));
    act(() => m.row('Search').click());
    expect(m.list()).toBeNull();
    expect(document.activeElement).not.toBe(m.tools());
    m.unmount();
  });

  it('choosing Import closes it before onPress runs, and focus is on Tools after', () => {
    const calls = [];
    const m = mount(
      bar({
        onOpenChange: (next) => calls.push(`open:${next}`),
        rows: rows(() => calls.push('import'), () => calls.push('export')),
      }),
    );
    focus(m.row('Import'));
    act(() => m.row('Import').click());
    expect(calls).toEqual(['open:false', 'import']);
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });

  it('choosing Export closes it, runs onPress, and focus is on Tools after', () => {
    const calls = [];
    const m = mount(
      bar({
        onOpenChange: (next) => calls.push(`open:${next}`),
        rows: rows(() => calls.push('import'), () => calls.push('export')),
      }),
    );
    focus(m.row('Export'));
    act(() => m.row('Export').click());
    expect(calls).toEqual(['open:false', 'export']);
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });

  it('held by a caller: choosing Import takes the list out of the markup and leaves Tools focused and closed', () => {
    const onImport = vi.fn();
    const m = mount(<Held onImport={onImport} />);
    focus(m.row('Import'));
    act(() => m.row('Import').click());
    expect(onImport).toHaveBeenCalledTimes(1);
    expect(m.list()).toBeNull();
    expect(m.tools().getAttribute('aria-expanded')).toBe('false');
    expect(m.tools().hasAttribute('aria-controls')).toBe(false);
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });

  it('held by a caller: Enter-style open then Escape closes it and returns focus to Tools', () => {
    const m = mount(<Held />);
    focus(m.tools());
    press(m.tools(), 'Escape');
    expect(m.list()).toBeNull();
    expect(document.activeElement).toBe(m.tools());
    act(() => m.tools().click());
    expect(m.list()).not.toBeNull();
    expect(document.activeElement).toBe(m.tools());
    m.unmount();
  });
});

describe('library BarList keys', () => {
  it('arrow keys do nothing: no call, focus where it was', () => {
    const onOpenChange = vi.fn();
    const m = mount(bar({ onOpenChange }));
    focus(m.row('Search'));
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      press(document.activeElement, key);
      expect(document.activeElement).toBe(m.row('Search'));
    }
    expect(onOpenChange).not.toHaveBeenCalled();
    m.unmount();
  });
});
