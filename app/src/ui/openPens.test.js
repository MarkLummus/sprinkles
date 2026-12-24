// 17-09 (SYNC-06, K50, A25): the pens open in this tab and, through Web Locks, in every tab of the device. A fake
// navigator.locks stands for the browser's, and a second import of the module for a second tab.
import { locks as nodeLocks } from 'node:worker_threads';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { claimDraft, devicePenVersionIds, openPenVersionIds, registerOpenPen, subscribeOpenPens } from './openPens.js';
import * as pens from './openPens.js';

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

// 261220-pyf (bug-sync-closed-window-pen-keeps-change-held): each tab holds a life lock, and a window whose held list
// has a pen it does not hold itself waits on the other tabs' life locks. Over Node's real lock manager; every lock a
// test takes is let go in afterEach and every name is unique to its test.
describe('bug-sync-closed-window-pen-keeps-change-held: the tab lock', () => {
  let releasers = [];
  let counter = 0;
  const nameFor = () => `sprinkles-tab:other-${process.pid}-${(counter += 1)}-${Date.now()}`;
  // Holds a lock as another tab would, until the returned call.
  function holdAsOtherTab(name) {
    let letGo = () => {};
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    const request = navigator.locks.request(name, () => held);
    request.catch(() => {});
    releasers.push(letGo);
    return async () => {
      letGo();
      await request;
    };
  }
  const tabLocks = async () => (await navigator.locks.query()).held.filter((lock) => lock.name.startsWith('sprinkles-tab:'));
  const tick = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

  afterEach(async () => {
    for (const letGo of releasers) letGo();
    releasers = [];
    await tick(5);
  });

  it('holdTabLock holds one lock whose name starts sprinkles-tab:, and its release lets it go', async () => {
    const release = pens.holdTabLock();
    releasers.push(release);
    await tick();
    expect(await tabLocks()).toHaveLength(1);
    release();
    await tick();
    expect(await tabLocks()).toHaveLength(0);
  });

  it('whenAnotherTabCloses stays pending while another tab\'s lock is held, and resolves true once it is let go', async () => {
    const name = nameFor();
    const letGo = holdAsOtherTab(name);
    await tick();
    const answer = pens.whenAnotherTabCloses();
    const state = await Promise.race([answer, tick(40).then(() => 'pending')]);
    expect(state).toBe('pending');
    await letGo();
    expect(await answer).toBe(true);
  });

  it('with no other tab\'s lock held it resolves false at once, and this tab\'s own lock is not another tab\'s', async () => {
    releasers.push(pens.holdTabLock());
    await tick();
    expect(await pens.whenAnotherTabCloses()).toBe(false);
  });

  // Node's lock manager keeps an aborted request in query().pending until the lock it waited on is let go (a browser
  // drops it at once), so the list is read after the other tab has let go; the aborted request never ran its callback.
  it('aborted through its signal it resolves false and leaves no sprinkles-tab: request pending', async () => {
    const letGo = holdAsOtherTab(nameFor());
    await tick();
    const controller = new AbortController();
    const answer = pens.whenAnotherTabCloses({ signal: controller.signal });
    await tick();
    expect((await navigator.locks.query()).pending.filter((lock) => lock.name.startsWith('sprinkles-tab:'))).not.toHaveLength(0);
    controller.abort();
    expect(await answer).toBe(false);
    await letGo();
    await tick();
    expect((await navigator.locks.query()).pending.filter((lock) => lock.name.startsWith('sprinkles-tab:'))).toHaveLength(0);
    expect(await tabLocks()).toHaveLength(0);
  });

  it('with no Web Locks holdTabLock does nothing and whenAnotherTabCloses resolves false', async () => {
    vi.stubGlobal('navigator', {});
    const release = pens.holdTabLock();
    expect(typeof release).toBe('function');
    release();
    expect(await pens.whenAnotherTabCloses()).toBe(false);
  });

  it('devicePenVersionIds lists no tab lock', async () => {
    releasers.push(pens.holdTabLock());
    holdAsOtherTab(nameFor());
    await tick();
    const ids = await devicePenVersionIds();
    expect([...ids].filter((id) => id.startsWith('sprinkles-tab:') || id.includes('other-'))).toEqual([]);
  });
});

describe('the one pen of a version (261223-rsk)', () => {
  const secondTab = async () => {
    vi.resetModules();
    return (await import('./openPens.js')).claimDraft;
  };
  const turn = () => new Promise((resolve) => setTimeout(resolve, 5));

  beforeEach(() => vi.stubGlobal('navigator', { locks: nodeLocks }));

  it('one tab has it at a time: another tab gets null, and gets it once it is let go', async () => {
    const claimInTab2 = await secondTab();
    const letGo = await claimDraft('v1');
    expect(letGo).toBeTypeOf('function');
    expect(await claimInTab2('v1')).toBeNull();
    const other = await claimInTab2('v2');
    expect(other).toBeTypeOf('function');
    other();
    letGo();
    await turn();
    const theirs = await claimInTab2('v1');
    expect(theirs).toBeTypeOf('function');
    expect(await claimDraft('v1')).toBeNull();
    theirs();
    await turn();
    const again = await claimDraft('v1');
    expect(again).toBeTypeOf('function');
    again();
  });

  it('asked for by two tabs at once, 20 times: exactly one gets it', async () => {
    const claimInTab2 = await secondTab();
    for (let i = 0; i < 20; i += 1) {
      const both = i % 2 === 0 ? [claimDraft('v1'), claimInTab2('v1')] : [claimInTab2('v1'), claimDraft('v1')];
      const got = (await Promise.all(both)).filter(Boolean);
      expect(got).toHaveLength(1);
      got[0]();
      await turn();
    }
  });

  it('a tab never refuses itself: its next claim waits for the one it is letting go of', async () => {
    const first = await claimDraft('v1');
    let second;
    const asked = claimDraft('v1').then((letGo) => {
      second = letGo;
    });
    await turn();
    expect(second).toBeUndefined();
    first();
    await asked;
    expect(second).toBeTypeOf('function');
    second();
  });

  it('is no pen of the sync engine: its lock is not in the list of open pens', async () => {
    const letGo = await claimDraft('v1');
    expect((await nodeLocks.query()).held.map((lock) => lock.name)).toContain('sprinkles-draft:v1');
    expect([...(await devicePenVersionIds())]).toEqual([]);
    letGo();
    await turn();
  });

  it.each([
    ['no Web Locks', undefined],
    ['a request the browser throws on', { request: () => { throw new Error('refused'); } }],
    ['a request the browser rejects', { request: async () => { throw new Error('refused'); } }],
  ])('%s: the answer is a claim, so nothing is refused', async (_name, locks) => {
    vi.stubGlobal('navigator', { locks });
    const letGo = await claimDraft('v1');
    expect(letGo).toBeTypeOf('function');
    letGo();
    expect(await claimDraft('v1')).toBeTypeOf('function');
  });
});
