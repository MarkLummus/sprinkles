// @vitest-environment jsdom
//
// The library AskNotice (Phase 17.1, D-15): the page notice that has buttons and waits for an answer. It
// is the built card with the caller's words and Buttons in it. jsdom, so what is proved here is the
// markup, the focus and the keys; the look is measured in the browsers.
import { describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AskNotice } from './AskNotice.jsx';
import { Button } from './Button.jsx';

const WORDS = 'Sprinkles is being used in another window. What is typed there is kept.';
const OTHER = 'Sprinkles is now being used in another window. Your draft is kept.';

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const render = (next) => {
    act(() => {
      root.render(next);
    });
  };
  render(element);
  return {
    container,
    render,
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

// A focused button outside the notice, to show that focus stayed or left.
function outsideButton() {
  const button = document.createElement('button');
  document.body.appendChild(button);
  button.focus();
  return button;
}

function keydown(element, key) {
  act(() => {
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
}

function countKeysAtDocument() {
  const seen = [];
  const listener = (event) => seen.push(event.key);
  document.addEventListener('keydown', listener);
  return { seen, stop: () => document.removeEventListener('keydown', listener) };
}

const notice = (props = {}) => (
  <AskNotice words={WORDS} {...props}>
    <Button variant="word">Cancel</Button>
    <Button>Use it here</Button>
  </AskNotice>
);

describe('library AskNotice', () => {
  it('renders a group named by its words, with one paragraph of the words and then the Buttons in the caller order', () => {
    const { container, unmount } = mount(notice());
    const group = container.firstElementChild;
    expect(group.className).toBe('sc-ask');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe(WORDS);
    const paragraphs = group.querySelectorAll('p');
    expect(paragraphs).toHaveLength(1);
    const words = paragraphs[0];
    expect(group.firstElementChild).toBe(words);
    expect(words.textContent).toBe(WORDS);
    expect(words.classList.contains('sc-ask__words')).toBe(true);
    expect(words.classList.contains('sc-ring')).toBe(true);
    expect(words.getAttribute('tabindex')).toBe('-1');
    const acts = words.nextElementSibling;
    expect(acts.className).toBe('sc-ask__acts');
    expect(group.lastElementChild).toBe(acts);
    expect([...acts.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Cancel', 'Use it here']);
    unmount();
  });

  it('moves no focus without takesFocus', () => {
    const outside = outsideButton();
    const view = mount(notice());
    expect(document.activeElement).toBe(outside);
    view.render(notice({ words: OTHER }));
    expect(document.activeElement).toBe(outside);
    view.unmount();
    outside.remove();
  });

  it('with takesFocus, gives its words focus after mount', () => {
    const outside = outsideButton();
    const view = mount(notice({ takesFocus: true }));
    expect(document.activeElement).toBe(view.container.querySelector('.sc-ask__words'));
    view.unmount();
    outside.remove();
  });

  it('does not take focus again on a later render with the same words, and does for new words', () => {
    const outside = outsideButton();
    const view = mount(notice({ takesFocus: true }));
    outside.focus();
    view.render(notice({ takesFocus: true }));
    expect(document.activeElement).toBe(outside);
    view.render(notice({ takesFocus: false }));
    view.render(notice({ takesFocus: true }));
    expect(document.activeElement).toBe(outside);
    view.render(notice({ takesFocus: true, words: OTHER }));
    expect(document.activeElement).toBe(view.container.querySelector('.sc-ask__words'));
    view.unmount();
    outside.remove();
  });

  it('takes focus when the caller first says so, and again when words that stood unasked between give way', () => {
    const outside = outsideButton();
    const view = mount(notice());
    view.render(notice({ takesFocus: true }));
    const words = () => view.container.querySelector('.sc-ask__words');
    expect(document.activeElement).toBe(words());
    view.render(notice({ words: OTHER }));
    outside.focus();
    view.render(notice({ takesFocus: true }));
    expect(document.activeElement).toBe(words());
    view.unmount();
    outside.remove();
  });

  it('calls onEscape once for Escape with focus inside, and the key goes no further', () => {
    const onEscape = vi.fn();
    const view = mount(notice({ onEscape, takesFocus: true }));
    const document_ = countKeysAtDocument();
    keydown(view.container.querySelector('.sc-ask__words'), 'Escape');
    expect(onEscape).toHaveBeenCalledTimes(1);
    keydown(view.container.querySelectorAll('button')[1], 'Escape');
    expect(onEscape).toHaveBeenCalledTimes(2);
    expect(document_.seen).toEqual([]);
    document_.stop();
    view.unmount();
  });

  it('leaves every other key alone', () => {
    const onEscape = vi.fn();
    const view = mount(notice({ onEscape }));
    const document_ = countKeysAtDocument();
    keydown(view.container.querySelector('button'), 'Enter');
    keydown(view.container.querySelector('button'), 'Tab');
    expect(onEscape).not.toHaveBeenCalled();
    expect(document_.seen).toEqual(['Enter', 'Tab']);
    document_.stop();
    view.unmount();
  });

  it('wordsState is carried as data-state on the words and moves no focus', () => {
    const outside = outsideButton();
    const view = mount(notice({ wordsState: 'focus', takesFocus: true }));
    expect(view.container.querySelector('.sc-ask__words').getAttribute('data-state')).toBe('focus');
    expect(document.activeElement).toBe(outside);
    view.unmount();
    outside.remove();
  });

  it('drops a caller\'s className and style', () => {
    const view = mount(notice({ className: 'mine', style: { color: 'red' } }));
    const group = view.container.firstElementChild;
    expect(group.className).toBe('sc-ask');
    expect(group.hasAttribute('style')).toBe(false);
    view.unmount();
  });
});
