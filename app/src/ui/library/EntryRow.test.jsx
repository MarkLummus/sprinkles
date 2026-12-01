// @vitest-environment jsdom
//
// The Entry list's double-press hold (quick 261130-l60, audit N1; narrowed in quick 261130-r3z): a pointer
// press on a Word that lands within 22 px of the last press that acted, and within 350 ms of it, is held. It
// lives in the list, not the Word, because the second press lands on a different Word, and a standalone Word
// must never be held.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { EntryList, EntryRow } from './EntryRow.jsx';
import { Button } from './Button.jsx';
import { TextLink } from './TextLink.jsx';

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

// A click from a mouse or a finger carries a detail of 1 or more, one from Enter or Space a detail of 0.
const press = (element, detail, x = 0, y = 0) => {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail, clientX: x, clientY: y }));
  });
};
const wait = (ms) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

function twoRows() {
  const spies = { word1: vi.fn(), word2: vi.fn(), link1: vi.fn(), link2: vi.fn() };
  const view = mount(
    <EntryList>
      <EntryRow
        what="One"
        happened="First"
        actions={
          <>
            <TextLink to="/components" onClick={spies.link1}>Open one</TextLink>
            <Button variant="word" onClick={spies.word1}>Clear</Button>
          </>
        }
      />
      <EntryRow
        what="Two"
        happened="Second"
        actions={
          <>
            <TextLink to="/components" onClick={spies.link2}>Open two</TextLink>
            <Button variant="word" onClick={spies.word2}>Clear</Button>
          </>
        }
      />
    </EntryList>,
  );
  const [word1, word2] = view.container.querySelectorAll('button.sc-link--word');
  const [link1, link2] = view.container.querySelectorAll('a.sc-link');
  return { ...view, spies, word1, word2, link1, link2 };
}

describe('the Entry list double-press hold', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('L1: holds a second pointer press at the same point within 350 ms, whatever its click count', () => {
    const { spies, word1, word2, unmount } = twoRows();
    press(word1, 1);
    expect(spies.word1).toHaveBeenCalledTimes(1);
    wait(150);
    press(word2, 1);
    expect(spies.word2).not.toHaveBeenCalled();
    wait(150);
    press(word2, 2);
    expect(spies.word2).not.toHaveBeenCalled();
    wait(600);
    press(word2, 1);
    expect(spies.word2).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('L2: keyboard presses (detail 0) are never held and start no window', () => {
    const { spies, word1, word2, unmount } = twoRows();
    press(word1, 0);
    press(word2, 0);
    expect(spies.word1).toHaveBeenCalledTimes(1);
    expect(spies.word2).toHaveBeenCalledTimes(1);
    press(word1, 1);
    expect(spies.word1).toHaveBeenCalledTimes(2);
    unmount();
  });

  it('L3: links are never held and start no window', () => {
    const { spies, word1, word2, link1, link2, unmount } = twoRows();
    press(word1, 1);
    press(link2, 1);
    expect(spies.link2).toHaveBeenCalledTimes(1);
    press(link1, 1);
    press(word2, 1);
    expect(spies.word2).not.toHaveBeenCalled();
    wait(600);
    press(link1, 1);
    press(word2, 1);
    expect(spies.word2).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('L4: a Word outside any Entry list is never held', () => {
    const spy = vi.fn();
    const { container, unmount } = mount(<Button variant="word" onClick={spy}>Clear</Button>);
    const word = container.querySelector('button');
    press(word, 1);
    press(word, 2);
    expect(spy).toHaveBeenCalledTimes(2);
    unmount();
  });

  it('L6: the 350 ms window runs from the press that acted, not from a held one', () => {
    const { spies, word1, word2, unmount } = twoRows();
    press(word1, 1, 600, 300);
    expect(spies.word1).toHaveBeenCalledTimes(1);
    wait(340);
    press(word2, 1, 600, 300);
    expect(spies.word2).not.toHaveBeenCalled();
    wait(20);
    press(word2, 1, 600, 300);
    expect(spies.word2).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('L7: a press more than 22 px from the last press that acted is never held', () => {
    const { spies, word1, word2, unmount } = twoRows();
    press(word1, 1, 600, 300);
    expect(spies.word1).toHaveBeenCalledTimes(1);
    press(word2, 1, 600, 370);
    expect(spies.word2).toHaveBeenCalledTimes(1);
    press(word2, 1, 600, 396);
    expect(spies.word2).toHaveBeenCalledTimes(2);
    press(word2, 1, 600, 418);
    expect(spies.word2).toHaveBeenCalledTimes(2);
    unmount();
  });

  it('L8: a held press does not move the point a later press is measured from', () => {
    const { spies, word1, word2, unmount } = twoRows();
    press(word1, 1, 600, 300);
    expect(spies.word1).toHaveBeenCalledTimes(1);
    wait(100);
    press(word2, 1, 600, 320);
    expect(spies.word2).not.toHaveBeenCalled();
    wait(100);
    press(word2, 1, 600, 340);
    expect(spies.word2).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('L5: the hold adds nothing to the markup', () => {
    const { container, unmount } = twoRows();
    expect(container.querySelector('ul.sc-entries').getAttributeNames()).toEqual(['class']);
    for (const row of container.querySelectorAll('li.sc-entry')) {
      expect(row.getAttributeNames()).toEqual(['class']);
    }
    unmount();
  });
});
