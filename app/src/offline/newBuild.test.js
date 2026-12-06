// 15-01: the store that owns the worker's lifecycle in the page (D-05 to D-08), over a fake registerSW.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newBuildSnapshot, startNewBuildWatch, subscribeNewBuild } from './newBuild.js';

function fakeRegisterSW() {
  const calls = [];
  const update = vi.fn();
  const registerSW = (options) => {
    calls.push(options);
    return update;
  };
  return { registerSW, calls, update };
}

let stop;
afterEach(() => {
  stop?.();
  stop = undefined;
});

describe('startNewBuildWatch', () => {
  it('registers once, immediately', () => {
    const fake = fakeRegisterSW();
    stop = startNewBuildWatch(fake.registerSW);
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0].immediate).toBe(true);
  });

  it('starts with nothing waiting and nothing taken over', () => {
    stop = startNewBuildWatch(fakeRegisterSW().registerSW);
    expect(newBuildSnapshot()).toEqual({ waiting: false, controlledByNew: false });
  });

  it('onNeedRefresh sets waiting and calls each subscriber once', () => {
    const fake = fakeRegisterSW();
    stop = startNewBuildWatch(fake.registerSW);
    const a = vi.fn();
    const b = vi.fn();
    subscribeNewBuild(a);
    subscribeNewBuild(b);
    fake.calls[0].onNeedRefresh();
    expect(newBuildSnapshot().waiting).toBe(true);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('onNeedReload sets controlledByNew and reloads nothing', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    try {
      const fake = fakeRegisterSW();
      stop = startNewBuildWatch(fake.registerSW);
      fake.calls[0].onNeedReload();
      expect(newBuildSnapshot().controlledByNew).toBe(true);
      expect(reload).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('hands out the same snapshot object until something changes', () => {
    const fake = fakeRegisterSW();
    stop = startNewBuildWatch(fake.registerSW);
    const first = newBuildSnapshot();
    expect(newBuildSnapshot()).toBe(first);
    fake.calls[0].onNeedRefresh();
    expect(newBuildSnapshot()).not.toBe(first);
    expect(newBuildSnapshot()).toBe(newBuildSnapshot());
  });

  it('an unsubscribed listener hears nothing more', () => {
    const fake = fakeRegisterSW();
    stop = startNewBuildWatch(fake.registerSW);
    const listener = vi.fn();
    const unsubscribe = subscribeNewBuild(listener);
    unsubscribe();
    fake.calls[0].onNeedRefresh();
    expect(listener).not.toHaveBeenCalled();
  });

  it('a registration error and a registration change nothing the page shows', () => {
    const fake = fakeRegisterSW();
    stop = startNewBuildWatch(fake.registerSW);
    const before = newBuildSnapshot();
    fake.calls[0].onRegisteredSW('/sw.js', {});
    fake.calls[0].onRegisterError(new Error('no'));
    expect(newBuildSnapshot()).toBe(before);
  });

  it('stop() puts everything back and drops the listeners', () => {
    const fake = fakeRegisterSW();
    const stopNow = startNewBuildWatch(fake.registerSW);
    const listener = vi.fn();
    subscribeNewBuild(listener);
    fake.calls[0].onNeedRefresh();
    listener.mockClear();
    stopNow();
    expect(newBuildSnapshot()).toEqual({ waiting: false, controlledByNew: false });
    const again = fakeRegisterSW();
    stop = startNewBuildWatch(again.registerSW);
    again.calls[0].onNeedRefresh();
    expect(listener).not.toHaveBeenCalled();
  });
});
