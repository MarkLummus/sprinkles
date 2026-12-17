// 17-09 (SYNC-06, K50, A25): the pens open in this tab and, through Web Locks, in every tab of the device. A fake
// navigator.locks stands for the browser's, and a second import of the module for a second tab.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { devicePenVersionIds, openPenVersionIds, registerOpenPen, subscribeOpenPens } from './openPens.js';

// A shared-mode Web Locks object: a request is granted on a later tick when `grantLate` is set, held until its
// callback's promise settles, and listed by query() while held.
function fakeLocks({ grantLate = false, releaseLag = 0 } = {}) {
  const held = [];
  return {
    held,
    requests: [],
    request(name, options, callback) {
      this.requests.push({ name, options });
      const entry = { name, mode: options?.mode ?? 'exclusive' };
      return (async () => {
        if (grantLate) await new Promise((resolve) => setTimeout(resolve, 5));
        held.push(entry);
        try {
          return await callback({ name });
        } finally {
          if (releaseLag) await new Promise((resolve) => setTimeout(resolve, releaseLag));
          held.splice(held.indexOf(entry), 1);
        }
      })();
    },
    async query() {
      return { held: held.map((entry) => ({ ...entry })), pending: [] };
    },
  };
}

let closers = [];
const open = (register, id) => {
  const close = register(id);
  closers.push(close);
  return close;
};

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  for (const close of closers) close();
  closers = [];
  vi.unstubAllGlobals();
});

describe('this tab\'s open pens', () => {
  it('registering twice and unregistering once keeps the id; the second unregister lets it go', () => {
    const first = open(registerOpenPen, 'v1');
    const second = open(registerOpenPen, 'v1');
    first();
    expect(openPenVersionIds().has('v1')).toBe(true);
    second();
    expect(openPenVersionIds().has('v1')).toBe(false);
  });

  it('an unregister called twice does nothing the second time', () => {
    const first = open(registerOpenPen, 'v1');
    open(registerOpenPen, 'v1');
    first();
    first();
    expect(openPenVersionIds().has('v1')).toBe(true);
  });

  it('listeners hear each change and stop when they unsubscribe', () => {
    const heard = [];
    const stop = subscribeOpenPens(() => heard.push([...openPenVersionIds()]));
    const close = registerOpenPen('v1');
    close();
    expect(heard).toEqual([['v1'], []]);
    stop();
    registerOpenPen('v2')();
    expect(heard).toHaveLength(2);
  });

  it('the answer is a copy: changing it changes no pen', () => {
    open(registerOpenPen, 'v1');
    openPenVersionIds().clear();
    expect(openPenVersionIds().has('v1')).toBe(true);
  });
});

describe('every tab of the device (K50)', () => {
  it('registerOpenPen holds sprinkles-pen:<id> in shared mode, and a second tab\'s devicePenVersionIds holds the id until the pen closes', async () => {
    const locks = fakeLocks();
    vi.stubGlobal('navigator', { locks });
    const close = open(registerOpenPen, 'v1');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(locks.requests).toEqual([{ name: 'sprinkles-pen:v1', options: { mode: 'shared' } }]);

    vi.resetModules();
    const tab2 = await import('./openPens.js');
    expect(tab2.openPenVersionIds().has('v1')).toBe(false);
    expect((await tab2.devicePenVersionIds()).has('v1')).toBe(true);

    close();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await tab2.devicePenVersionIds()).has('v1')).toBe(false);
  });

  it('a pen opened twice in a tab holds one lock until both close', async () => {
    const locks = fakeLocks();
    vi.stubGlobal('navigator', { locks });
    const first = open(registerOpenPen, 'v1');
    const second = open(registerOpenPen, 'v1');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(locks.requests).toHaveLength(1);
    first();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(locks.held).toHaveLength(1);
    second();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(locks.held).toHaveLength(0);
  });

  it('this tab\'s set holds the ids and the other tabs\' locks add theirs', async () => {
    const locks = fakeLocks();
    vi.stubGlobal('navigator', { locks });
    vi.resetModules();
    const tab2 = await import('./openPens.js');
    const closeOther = tab2.registerOpenPen('v-other');
    open(registerOpenPen, 'v-mine');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect([...(await devicePenVersionIds())].sort()).toEqual(['v-mine', 'v-other']);
    closeOther();
  });

  it('a lock that is not a pen\'s is left out', async () => {
    const locks = fakeLocks();
    vi.stubGlobal('navigator', { locks });
    locks.held.push({ name: 'sprinkles-sync', mode: 'exclusive' }, { name: 'sprinkles-pen:v9', mode: 'shared' });
    expect([...(await devicePenVersionIds())]).toEqual(['v9']);
  });

  it('with no navigator.locks it resolves this tab\'s set', async () => {
    vi.stubGlobal('navigator', {});
    open(registerOpenPen, 'v1');
    expect([...(await devicePenVersionIds())]).toEqual(['v1']);
  });

  it('a lock query that fails leaves this tab\'s set', async () => {
    const locks = fakeLocks();
    locks.query = async () => {
      throw new Error('no list');
    };
    vi.stubGlobal('navigator', { locks });
    open(registerOpenPen, 'v1');
    expect([...(await devicePenVersionIds())]).toEqual(['v1']);
  });

  it('a lock this tab has let go of, still listed for an instant, is no pen', async () => {
    const locks = fakeLocks({ releaseLag: 20 });
    vi.stubGlobal('navigator', { locks });
    const close = open(registerOpenPen, 'v1');
    await new Promise((resolve) => setTimeout(resolve, 0));
    close();
    expect(locks.held).toHaveLength(1); // still listed
    expect((await devicePenVersionIds()).has('v1')).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(locks.held).toHaveLength(0);
  });

  it('a lock another tab holds on the same version stays a pen while this tab\'s own is let go', async () => {
    const locks = fakeLocks({ releaseLag: 20 });
    vi.stubGlobal('navigator', { locks });
    vi.resetModules();
    const tab2 = await import('./openPens.js');
    const closeOther = tab2.registerOpenPen('v1');
    const close = open(registerOpenPen, 'v1');
    await new Promise((resolve) => setTimeout(resolve, 0));
    close();
    expect((await devicePenVersionIds()).has('v1')).toBe(true);
    closeOther();
  });

  it('registerOpenPen has the id in openPenVersionIds() when it returns, before its lock is granted', async () => {
    const locks = fakeLocks({ grantLate: true });
    vi.stubGlobal('navigator', { locks });
    const close = open(registerOpenPen, 'v1');
    expect(openPenVersionIds().has('v1')).toBe(true);
    expect(locks.held).toHaveLength(0);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(locks.held).toHaveLength(1);
    close();
  });

  // The fake locks above settle a request only after their own release, so this is the test that sees the same-step close.
  it('a pen closed and asked about in the same step is no pen, over Node\'s real lock manager (no stub)', async () => {
    expect(typeof globalThis.navigator?.locks?.query).toBe('function');
    const close = open(registerOpenPen, 'v-real-lock');
    await new Promise((resolve) => setTimeout(resolve, 20));
    const snapshot = await globalThis.navigator.locks.query();
    expect(snapshot.held.some((lock) => lock.name === 'sprinkles-pen:v-real-lock')).toBe(true);
    expect((await devicePenVersionIds()).has('v-real-lock')).toBe(true);
    close();
    expect((await devicePenVersionIds()).has('v-real-lock')).toBe(false);
  });
});
