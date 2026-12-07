// 15-01: the store that owns the worker's lifecycle in the page (D-05 to D-08), over a fake registerSW.
// 15-07: the Update sequence (takeNewBuild) and the event checks, over the same fake.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newBuildSnapshot, startNewBuildWatch, subscribeNewBuild, takeNewBuild } from './newBuild.js';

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
  vi.useRealTimers();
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

// ---- 15-07: the Update sequence and the event checks ----

function deferred() {
  const d = {};
  d.promise = new Promise((resolve, reject) => {
    d.resolve = resolve;
    d.reject = reject;
  });
  return d;
}

// Only microtasks: the fake timers never advance, so anything that ran ran without a timer or a task.
async function microtasks() {
  for (let i = 0; i < 20; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
}

function fakeDocWin() {
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const win = new EventTarget();
  return { doc, win };
}

// A watch over fakes, with a build waiting unless `waiting` is false.
function watching({ waiting = true } = {}) {
  const fake = fakeRegisterSW();
  const { doc, win } = fakeDocWin();
  stop = startNewBuildWatch(fake.registerSW, { doc, win });
  if (waiting) fake.calls[0].onNeedRefresh();
  return { ...fake, doc, win };
}

describe('takeNewBuild (D-05, RESEARCH Pattern 3, T-15-19)', () => {
  it('returns nothing when nothing waits, and calls neither flush nor reload', async () => {
    watching({ waiting: false });
    const flush = vi.fn().mockResolvedValue(true);
    const reload = vi.fn();
    await expect(takeNewBuild({ flush, reload })).resolves.toBe('nothing');
    expect(flush).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('a flush that answers false stops everything: no takeover, no reload', async () => {
    const w = watching();
    const reload = vi.fn();
    await expect(takeNewBuild({ flush: () => Promise.resolve(false), reload })).resolves.toBe('flush-failed');
    expect(w.update).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('a flush that rejects stops everything the same way', async () => {
    const w = watching();
    const reload = vi.fn();
    await expect(takeNewBuild({ flush: () => Promise.reject(new Error('store down')), reload })).resolves.toBe('flush-failed');
    expect(w.update).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('a flush that answers anything but true counts as failed', async () => {
    const w = watching();
    const reload = vi.fn();
    await expect(takeNewBuild({ flush: () => Promise.resolve(undefined), reload })).resolves.toBe('flush-failed');
    expect(w.update).not.toHaveBeenCalled();
  });

  it('times out when the new worker never takes over, and reloads nothing', async () => {
    vi.useFakeTimers();
    const w = watching();
    const reload = vi.fn();
    const flush = vi.fn().mockResolvedValue(true);
    const result = takeNewBuild({ flush, reload, timeoutMs: 1000 });
    await vi.advanceTimersByTimeAsync(999);
    expect(w.update).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe('timeout');
    expect(reload).not.toHaveBeenCalled();
    expect(flush).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("flushes, asks for the takeover once, flushes again when it controls the page, and reloads in that flush's continuation", async () => {
    vi.useFakeTimers();
    const w = watching();
    const reload = vi.fn();
    const first = deferred();
    const second = deferred();
    const flush = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const result = takeNewBuild({ flush, reload });
    await microtasks();
    expect(flush).toHaveBeenCalledTimes(1);
    expect(w.update).not.toHaveBeenCalled();

    first.resolve(true);
    await microtasks();
    expect(w.update).toHaveBeenCalledTimes(1);
    const args = w.update.mock.calls[0];
    expect(args.length === 0 || args[0] === true).toBe(true);
    expect(reload).not.toHaveBeenCalled();

    w.calls[0].onNeedReload();
    await microtasks();
    expect(flush).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();

    second.resolve(true);
    // No timer was advanced and no task ran: only the flush's own continuation can have reloaded.
    await microtasks();
    expect(reload).toHaveBeenCalledTimes(1);
    await expect(result).resolves.toBe('reloaded');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not reload when the second flush answers false, or rejects', async () => {
    for (const second of [() => Promise.resolve(false), () => Promise.reject(new Error('store down'))]) {
      const w = watching();
      const reload = vi.fn();
      const flush = vi.fn().mockResolvedValueOnce(true).mockImplementationOnce(second);
      const result = takeNewBuild({ flush, reload });
      // eslint-disable-next-line no-await-in-loop
      await microtasks();
      w.calls[0].onNeedReload();
      // eslint-disable-next-line no-await-in-loop
      await expect(result).resolves.toBe('flush-failed');
      expect(reload).not.toHaveBeenCalled();
      stop();
    }
  });

  it('two calls before the first settles run once: one takeover request, one time limit', async () => {
    vi.useFakeTimers();
    const w = watching();
    const reload = vi.fn();
    const first = deferred();
    const flush = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValue(true);
    const a = takeNewBuild({ flush, reload, timeoutMs: 1000 });
    const b = takeNewBuild({ flush, reload, timeoutMs: 1000 });
    first.resolve(true);
    await microtasks();
    expect(w.update).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(a).resolves.toBe('timeout');
    await expect(b).resolves.toBe('timeout');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('after a flush-failed result a new call runs again', async () => {
    const w = watching();
    const reload = vi.fn();
    const flush = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    await expect(takeNewBuild({ flush, reload })).resolves.toBe('flush-failed');
    const again = takeNewBuild({ flush, reload });
    await microtasks();
    expect(flush).toHaveBeenCalledTimes(2);
    expect(w.update).toHaveBeenCalledTimes(1);
    w.calls[0].onNeedReload();
    await expect(again).resolves.toBe('reloaded');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('after a timeout a new call runs again', async () => {
    vi.useFakeTimers();
    const w = watching();
    const flush = vi.fn().mockResolvedValue(true);
    const first = takeNewBuild({ flush, reload: vi.fn(), timeoutMs: 100 });
    await vi.advanceTimersByTimeAsync(100);
    await expect(first).resolves.toBe('timeout');
    const again = takeNewBuild({ flush, reload: vi.fn(), timeoutMs: 100 });
    await microtasks();
    expect(w.update).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(100);
    await expect(again).resolves.toBe('timeout');
  });

  it('when another tab already took the build over: flush, then reload, with no takeover request', async () => {
    const w = watching({ waiting: false });
    w.calls[0].onNeedReload();
    const reload = vi.fn();
    const flush = vi.fn().mockResolvedValue(true);
    await expect(takeNewBuild({ flush, reload })).resolves.toBe('reloaded');
    expect(flush).toHaveBeenCalledTimes(1);
    expect(w.update).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('when another tab took the build over and the flush fails: no reload', async () => {
    const w = watching({ waiting: false });
    w.calls[0].onNeedReload();
    const reload = vi.fn();
    await expect(takeNewBuild({ flush: () => Promise.resolve(false), reload })).resolves.toBe('flush-failed');
    expect(reload).not.toHaveBeenCalled();
  });

  it('a takeover with no press never reloads and leaves the offer standing (D-08, T-15-20)', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    try {
      const w = watching();
      w.calls[0].onNeedReload();
      await microtasks();
      expect(reload).not.toHaveBeenCalled();
      expect(newBuildSnapshot()).toEqual({ waiting: true, controlledByNew: true });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('never calls the update function with false', async () => {
    const w = watching();
    const reload = vi.fn();
    const result = takeNewBuild({ flush: () => Promise.resolve(true), reload });
    await microtasks();
    w.calls[0].onNeedReload();
    await result;
    for (const args of w.update.mock.calls) expect(args[0]).not.toBe(false);
  });
});

describe('the event checks (D-07, T-15-22)', () => {
  function registered({ update = vi.fn().mockResolvedValue(undefined) } = {}) {
    const w = watching({ waiting: false });
    w.calls[0].onRegisteredSW('/sw.js', { update });
    return { ...w, registrationUpdate: update };
  }

  it('a visibilitychange to visible and an online event each ask the registration once', () => {
    const w = registered();
    w.doc.dispatchEvent(new Event('visibilitychange'));
    expect(w.registrationUpdate).toHaveBeenCalledTimes(1);
    w.win.dispatchEvent(new Event('online'));
    expect(w.registrationUpdate).toHaveBeenCalledTimes(2);
  });

  it('a visibilitychange to hidden asks nothing', () => {
    const w = registered();
    w.doc.visibilityState = 'hidden';
    w.doc.dispatchEvent(new Event('visibilitychange'));
    expect(w.registrationUpdate).not.toHaveBeenCalled();
  });

  it('a rejected check is caught, and so is one that throws at once', async () => {
    const rejected = registered({ update: vi.fn().mockRejectedValue(new Error('session ran out')) });
    rejected.doc.dispatchEvent(new Event('visibilitychange'));
    await microtasks();
    expect(rejected.registrationUpdate).toHaveBeenCalledTimes(1);
    stop();
    const thrown = registered({
      update: vi.fn(() => {
        throw new Error('no registration');
      }),
    });
    expect(() => thrown.win.dispatchEvent(new Event('online'))).not.toThrow();
  });

  it('starts no timer and no interval', () => {
    vi.useFakeTimers();
    registered();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('registering twice listens once', () => {
    const w = registered();
    w.calls[0].onRegisteredSW('/sw.js', { update: w.registrationUpdate });
    w.doc.dispatchEvent(new Event('visibilitychange'));
    expect(w.registrationUpdate).toHaveBeenCalledTimes(1);
  });

  it('stop() removes both listeners', () => {
    const w = registered();
    const removed = [];
    const docRemove = w.doc.removeEventListener.bind(w.doc);
    const winRemove = w.win.removeEventListener.bind(w.win);
    w.doc.removeEventListener = (type, ...rest) => {
      removed.push(type);
      docRemove(type, ...rest);
    };
    w.win.removeEventListener = (type, ...rest) => {
      removed.push(type);
      winRemove(type, ...rest);
    };
    stop();
    stop = undefined;
    expect(removed.sort()).toEqual(['online', 'visibilitychange']);
    w.doc.dispatchEvent(new Event('visibilitychange'));
    w.win.dispatchEvent(new Event('online'));
    expect(w.registrationUpdate).not.toHaveBeenCalled();
  });
});
