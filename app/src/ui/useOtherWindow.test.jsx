// @vitest-environment jsdom
//
// 17.1-02 (D-06): one hook says that another window changed something, once the maker is here to see it. The
// repository is a stand-in with its two subscriptions; the page's visibility and its pageshow are made by hand.
import { StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOtherWindow } from './useOtherWindow.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let shown = 'visible';
let mounted = null;

beforeEach(() => {
  shown = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => shown });
  vi.useFakeTimers();
});

afterEach(() => {
  if (mounted) act(() => mounted.unmount());
  mounted = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete document.visibilityState;
});

function fakeRepository() {
  const store = new Set();
  const drafts = new Set();
  const subscribe = (set) => (listener) => {
    set.add(listener);
    return () => set.delete(listener);
  };
  return {
    repository: { subscribeStoreChange: subscribe(store), subscribeDraftChange: subscribe(drafts) },
    listeners: () => store.size + drafts.size,
    save: (event = { otherTab: true, recipeIds: null }) => act(() => [...store].forEach((listener) => listener(event))),
    draft: (event = { otherTab: true }) => act(() => [...drafts].forEach((listener) => listener(event))),
  };
}

function mount(repository, { strict = false } = {}) {
  const onChange = vi.fn();
  function Host() {
    useOtherWindow(repository, onChange);
    return null;
  }
  mounted = createRoot(document.createElement('div'));
  act(() => mounted.render(strict ? <StrictMode><Host /></StrictMode> : <Host />));
  return onChange;
}

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const see = (state) =>
  act(() => {
    shown = state;
    document.dispatchEvent(new Event('visibilitychange'));
  });
const pageshow = (persisted) =>
  act(() => {
    const event = new Event('pageshow');
    Object.defineProperty(event, 'persisted', { value: persisted });
    window.dispatchEvent(event);
  });

describe('useOtherWindow', () => {
  it('gives one call 300 ms after another window\'s Save', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    other.save();
    wait(299);
    expect(onChange).not.toHaveBeenCalled();
    wait(1);
    expect(onChange.mock.calls).toEqual([[{ saved: true, drafts: false }]]);
  });

  it('says a draft of another window as a draft', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    other.draft();
    wait(300);
    expect(onChange.mock.calls).toEqual([[{ saved: false, drafts: true }]]);
  });

  it('joins ten events within 300 ms into one call', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository, { strict: true });
    for (let i = 0; i < 5; i += 1) {
      other.save();
      wait(14);
      other.draft();
      wait(14);
    }
    wait(1000);
    expect(onChange.mock.calls).toEqual([[{ saved: true, drafts: true }]]);
  });

  it('says nothing of this window\'s own writes', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    other.save({ saved: true });
    other.save(undefined);
    // Called with no argument, as this window's draft writes are.
    other.draft(undefined);
    wait(1000);
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('while the page is hidden calls nothing, and once when it is seen', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    see('hidden');
    other.save();
    wait(1000);
    other.draft();
    wait(1000);
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    see('visible');
    wait(1000);
    expect(onChange.mock.calls).toEqual([[{ saved: true, drafts: true }]]);
  });

  it('calls nothing on becoming visible when nothing changed while hidden', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    see('hidden');
    see('visible');
    wait(1000);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('says both on a page brought back from the cache, which hears no message', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    pageshow(false);
    wait(1000);
    expect(onChange).not.toHaveBeenCalled();
    pageshow(true);
    wait(300);
    expect(onChange.mock.calls).toEqual([[{ saved: true, drafts: true }]]);
  });

  it('leaves no call, timer or listener once unmounted', () => {
    const other = fakeRepository();
    const onChange = mount(other.repository);
    other.save();
    act(() => mounted.unmount());
    mounted = null;
    expect(other.listeners()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    see('visible');
    pageshow(true);
    wait(1000);
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('with a repository that has neither subscription: no call and no error', () => {
    const onChange = mount({});
    wait(1000);
    expect(onChange).not.toHaveBeenCalled();
  });
});
