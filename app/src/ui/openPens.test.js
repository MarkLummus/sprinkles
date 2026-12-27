// 17-09 (SYNC-06, K50, A25): the pens open in this tab and, through Web Locks, in every tab of the device. A fake
// navigator.locks stands for the browser's, and a second import of the module for a second tab.
import { locks as nodeLocks } from 'node:worker_threads';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { claimDraft, devicePenVersionIds, markNewWindow, olderWindowHas, openPenVersionIds, otherWindowHas, registerOpenPen, subscribeOpenPens } from './openPens.js';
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
  vi.useRealTimers();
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
// 17.1: WebKit takes the locks of a page it keeps in its back/forward cache, and rejects their requests when it is back.
it('a pen lock taken from an open pen is asked for again, and one taken from a closed pen is not', async () => {
  const taken = [];
  const request = vi.fn((name, options, act) => new Promise((resolve, reject) => {
    act({ name });
    taken.push(() => reject(new DOMException('going away', 'AbortError')));
  }));
  vi.stubGlobal('navigator', { locks: { request } });
  const close = registerOpenPen('versions:v1');
  taken[0]();
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  close();
  taken[1]();
  await new Promise((resolve) => setTimeout(resolve, 5));
  expect(request).toHaveBeenCalledTimes(2);
});

// 17.1, D-19: an older window holds the pen lock and no mark; a newer one that lost the place holds both.
describe('a Rename open in an older window', () => {
  const KEY = 'recipes:r1';
  const pen = (clientId, key = KEY) => ({ name: `sprinkles-pen:${key}`, clientId, mode: 'shared' });
  const mark = (clientId) => ({ name: 'sprinkles-new-window', clientId, mode: 'shared' });
  const grants = (name, _options, act) => Promise.resolve(act({ name }));
  it.each([
    ['an older window has it', [mark('me'), pen('old')], true],
    ['an older one beside a newer that lost the place', [mark('me'), mark('new'), pen('new'), pen('old')], true],
    ['only a newer window that lost the place', [mark('me'), mark('new'), pen('new')], false],
    ['only this window', [mark('me'), pen('me')], false],
    ['an older window has another recipe', [mark('me'), pen('old', 'recipes:r2')], false],
    ['nobody', [mark('me')], false],
  ])('%s', async (_name, held, answer) => {
    vi.stubGlobal('navigator', { locks: { request: grants, query: async () => ({ held }) } });
    closers.push(markNewWindow());
    expect(await olderWindowHas(KEY)).toBe(answer);
  });

  // Its own Rename would be taken for an older window's.
  it.each([
    ['was refused', () => Promise.reject(new Error('no'))],
    ['has not been granted yet', () => new Promise((end) => closers.push(end))],
  ])('no, while the mark of this window %s', async (_name, request) => {
    vi.stubGlobal('navigator', { locks: { request, query: async () => ({ held: [pen('me')] }) } });
    closers.push(markNewWindow());
    expect(await olderWindowHas(KEY)).toBe(false);
  });

  it.each([
    ['no Web Locks', undefined],
    ['a list that throws', { request: grants, query: () => { throw new Error('no'); } }],
    ['a list with nothing in it', { request: grants, query: async () => ({}) }],
    ['a list that never comes', { request: grants, query: () => new Promise(() => {}) }],
  ])('%s: no', async (_name, locks) => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { locks });
    closers.push(markNewWindow());
    const asked = olderWindowHas(KEY);
    await vi.advanceTimersByTimeAsync(1100);
    expect(await asked).toBe(false);
  });

  it('the mark is one shared lock until it is let go, and no pen of the sync engine', async () => {
    const marks = async () => (await nodeLocks.query()).held.filter((lock) => lock.name === 'sprinkles-new-window').length;
    vi.stubGlobal('navigator', { locks: nodeLocks });
    const second = markNewWindow();
    await vi.waitFor(async () => expect(await marks()).toBeGreaterThan(0));
    expect([...(await devicePenVersionIds())]).toEqual([]);
    second();
    await vi.waitFor(async () => expect(await marks()).toBe(0));
  });
});

// Quick 261226-tio: whether another window has a pen open on the record, told by the client id of the locks.
describe('otherWindowHas', () => {
  const KEY = 'recipes:r1';
  const pen = (clientId, key = KEY) => ({ name: `sprinkles-pen:${key}`, clientId, mode: 'shared' });
  // This window's requests are listed under its own client id while they are held, beside what `held` names.
  const clientLocks = (held) => {
    const mine = [];
    return {
      async request(name, act) {
        const entry = { name, clientId: 'me', mode: 'exclusive' };
        mine.push(entry);
        try {
          return await act({ name });
        } finally {
          mine.splice(mine.indexOf(entry), 1);
        }
      },
      query: async () => ({ held: [...held, ...mine] }),
    };
  };
  it.each([
    ["this window's pen alone", [pen('me')], false],
    ["another window's pen on the record", [pen('other')], true],
    ["another window's beside this window's own", [pen('me'), pen('other')], true],
    ["another window's pen on another record", [pen('other', 'recipes:r2')], false],
    ['nobody', [], false],
  ])('%s', async (_name, held, answer) => {
    vi.stubGlobal('navigator', { locks: clientLocks(held) });
    expect(await otherWindowHas(KEY)).toBe(answer);
  });

  // Every doubt says yes, which holds the other device's change and loses nothing.
  const grants = clientLocks([]).request;
  it.each([
    ['no Web Locks', undefined],
    ['a list that throws', { request: grants, query: () => { throw new Error('no'); } }],
    ['a list with nothing in it', { request: grants, query: async () => ({}) }],
    ['a list that never comes', { request: grants, query: () => new Promise(() => {}) }],
  ])('%s: yes', async (_name, locks) => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { locks });
    let answer = null;
    const asked = otherWindowHas(KEY).then((value) => (answer = value));
    await vi.advanceTimersByTimeAsync(1000);
    expect(answer).toBe(true);
    await asked;
  });
});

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

  // 17.1: another window is let in after it, so the end of the lock can be waited for.
  it('its release answers a promise that ends when the lock has ended, so another window can be let in after it', async () => {
    let end;
    const over = new Promise((resolve) => (end = resolve));
    // A lock manager that lets go only when the test says so.
    vi.stubGlobal('navigator', { locks: { request: (name, _options, act) => Promise.resolve(act({ name })).then(() => over) } });
    const letGo = await claimDraft('v1');
    let ended = false;
    const released = letGo().then(() => (ended = true));
    await turn();
    expect(ended).toBe(false);
    end();
    await released;
    expect(ended).toBe(true);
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

  it('a lock manager that never answers: a claim after a second, and the next one too', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { locks: { request: () => new Promise(() => {}) } });
    for (let i = 0; i < 2; i += 1) {
      const asked = claimDraft('v-dead');
      await vi.advanceTimersByTimeAsync(2100);
      const letGo = await asked;
      expect(letGo).toBeTypeOf('function');
      letGo();
    }
  });
});
