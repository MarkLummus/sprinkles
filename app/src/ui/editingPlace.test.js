// Phase 17.1: the one editing window of a browser. The locks are Node's own Web Locks; two instances are two windows,
// joined by a channel whose messages a test can hold back or drop.
import { locks as nodeLocks } from 'node:worker_threads';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEditingPlace } from './editingPlace.js';

const PLACE = 'sprinkles-edit';
const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
let closers = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
  vi.useRealTimers();
  await vi.waitFor(async () => expect((await nodeLocks.query()).held.filter((l) => l.name === PLACE)).toEqual([]));
});

// Windows over one lock manager. `drop(message, from)` true loses a message.
function browser({ drop = () => false, locks = () => nodeLocks } = {}) {
  const ends = [];
  const open = (name, { flush = async () => true } = {}) => {
    const lost = [];
    const place = createEditingPlace({ locks });
    const end = {
      onmessage: null,
      close() {},
      postMessage(data) {
        for (const other of ends) if (other !== end && !drop(data, name)) queueMicrotask(() => other.onmessage?.({ data: structuredClone(data) }));
      },
    };
    ends.push(end);
    const stop = place.connect({ channel: end, flush, onLost: (left) => lost.push(left.map((one) => one.kind)) });
    closers.push(stop);
    // Opens a form, as a page does; `closed` tells when it was put away.
    const form = async (take = 'takePlace', more = {}) => {
      const mine = { closed: 0, putAway: () => { mine.closed += 1; return { kind: 'draft', done: Promise.resolve() }; }, ...more };
      const release = await place[take](mine);
      if (release) closers.push(release);
      return release && Object.assign(mine, { release });
    };
    return { place, lost, form, end };
  };
  return { open };
}
const heldNow = async () => (await nodeLocks.query()).held.filter((lock) => lock.name === PLACE).length;

describe('one window', () => {
  it('holds nothing until a form opens, and nothing once the last one closes', async () => {
    const a = browser().open('a');
    expect(await heldNow()).toBe(0);
    const pen = await a.form();
    const rename = await a.form();
    pen.release();
    await tick();
    expect(await heldNow()).toBe(1);
    rename.release();
    rename.release();
    await tick();
    expect(await heldNow()).toBe(0);
  });

  it('one form given back and taken again at once still holds', async () => {
    const a = browser().open('a');
    const pen = {};
    const first = await a.place.takePlace(pen);
    const second = await a.place.takePlace(pen);
    closers.push(second);
    first();
    await tick(20);
    expect(await heldNow()).toBe(1);
  });

  it('is never refused because of itself: taken, given back and taken in one tick, as StrictMode does', async () => {
    const a = browser().open('a');
    const [first, second] = await Promise.all([a.form(), a.form()]);
    first.release();
    second.release();
    expect(await a.form()).not.toBeNull();
  });

  it.each([
    ['no Web Locks', () => null],
    ['a request that throws', () => ({ request() { throw new Error('no'); }, query: async () => ({ held: [] }) })],
    ['a request that rejects', () => ({ request: async () => { throw new DOMException('no', 'InvalidStateError'); }, query: async () => { throw new Error('no'); } })],
  ])('with %s it can edit, and takes over at once', async (_name, locks) => {
    const { open } = browser({ locks });
    expect(await open('a').form()).not.toBeNull();
    expect(await open('b').form('takeOver')).not.toBeNull();
  });

  it('a hang of its own does not use up the wait: the answer that came meanwhile is heard, and it is refused', async () => {
    // As the engines do: the answer is a task of its own, and runs after a timer that fell due during the hang.
    const locks = { query: async () => ({ held: [] }), request: async (_name, _options, act) => { await tick(20); await new Promise(setImmediate); return act(null); } };
    const got = browser({ locks: () => locks }).open('b').form();
    await tick(0);
    for (const end = Date.now() + 1500; Date.now() < end; );
    expect(await got).toBeNull();
  });

  it('a refusal that comes after it has let itself in closes the form, with the notice', async () => {
    const { open } = browser();
    const a = await open('a').form();
    const late = { query: () => nodeLocks.query(), request: async (...asked) => { await tick(1200); return nodeLocks.request(...asked); } };
    const b = browser({ locks: () => late }).open('b');
    const pen = await b.form();
    expect([pen !== null, pen.closed]).toEqual([true, 0]);
    await vi.waitFor(() => expect([pen.closed, b.lost]).toEqual([1, [['draft']]]), 4000);
    expect([b.place.seemsElsewhere(), a.closed, await heldNow()]).toEqual([true, 0, 1]);
  });

  it('a request that never answers lets it edit after a second', async () => {
    vi.useFakeTimers();
    const a = browser({ locks: () => ({ request: () => new Promise(() => {}), query: () => new Promise(() => {}) }) }).open('a');
    const got = a.form();
    await vi.advanceTimersByTimeAsync(1100);
    expect(await got).not.toBeNull();
  });
});

describe('a lock list that never answers', () => {
  it('holds up neither look nor a taking over for more than a second', async () => {
    vi.useFakeTimers();
    const locks = { request: (name, options, act) => (options.steal ? act({}) : new Promise(() => {})), query: () => new Promise(() => {}) };
    const a = browser({ locks: () => locks }).open('a');
    let looked = false;
    a.place.look().then(() => { looked = true; });
    const over = a.form('takeOver');
    await vi.advanceTimersByTimeAsync(1100);
    expect(looked).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await over).not.toBeNull();
  });

  it("nor does a sleeper's draft lock that no request can take", async () => {
    vi.useFakeTimers();
    const held = [{ name: PLACE, clientId: 'x' }, { name: 'sprinkles-draft:v1', clientId: 'x' }];
    const locks = { request: (name, options, act) => (options.steal && name === PLACE ? act({}) : new Promise(() => {})), query: async () => ({ held }) };
    const over = browser({ locks: () => locks }).open('a').form('takeOver');
    await vi.advanceTimersByTimeAsync(4100);
    expect(await over).not.toBeNull();
  });
});

describe('a second window', () => {
  it('is refused while a form is open, and free once it closes', async () => {
    const { open } = browser();
    const [a, b] = [open('a'), open('b')];
    const pen = await a.form();
    expect(await b.form()).toBeNull();
    expect(b.place.seemsElsewhere()).toBe(true);
    pen.release();
    await tick();
    expect(b.place.seemsElsewhere()).toBe(false);
    expect(await b.form()).not.toBeNull();
    expect([a.lost, b.lost]).toEqual([[], []]);
  });

  it('Use it here: the Save ends, the words are written, the form closes, and only then is it let in', async () => {
    const said = [];
    const { open } = browser();
    const a = open('a', { flush: async () => { await tick(10); said.push('written'); return true; } });
    const b = open('b');
    await a.form('takePlace', {
      saving: async () => { await tick(20); said.push('saved'); },
      putAway: () => { said.push('closed'); return { kind: 'draft', done: tick(10).then(() => said.push('claim gone')) }; },
    });
    await b.form('takeOver');
    said.push('in');
    expect([...new Set(said)]).toEqual(['saved', 'written', 'closed', 'claim gone', 'in']);
    expect(a.lost).toEqual([['draft']]);
    expect(await a.form()).toBeNull();
  });

  it('a Save that begins while the words are written ends first too', async () => {
    const { open } = browser();
    let save = null;
    let ended = false;
    const a = open('a', { flush: async () => { await tick(10); save ??= tick(100).then(() => { ended = true; }); return true; } });
    await a.form('takePlace', { saving: () => save });
    expect(await open('b').form('takeOver')).not.toBeNull();
    expect(ended).toBe(true);
  });

  it('a refusal stands also when the answer before it was lost', async () => {
    const { open } = browser({ drop: (message) => message.type === 'ack' });
    const a = open('a', { flush: async () => false });
    const pen = await a.form();
    expect(await open('b').form('takeOver')).toBeNull();
    expect([pen.closed, a.lost, await heldNow()]).toEqual([0, [], 1]);
  });

  it('words that cannot be written: nothing is swapped', async () => {
    const { open } = browser();
    const a = open('a', { flush: async () => false });
    const pen = await a.form();
    expect(await open('b').form('takeOver')).toBeNull();
    expect([pen.closed, a.lost]).toEqual([0, []]);
    expect(await heldNow()).toBe(1);
  });

  it('a flush that throws, and one that never ends, swap nothing', async () => {
    const { open } = browser();
    const a = open('a', { flush: async () => { throw new Error('no'); } });
    const pen = await a.form();
    const b = open('b');
    expect(await b.form('takeOver')).toBeNull();
    pen.release();
    await tick();
    const c = open('c', { flush: () => new Promise(() => {}) });
    const other = await c.form();
    vi.useFakeTimers();
    const got = b.form('takeOver');
    await vi.advanceTimersByTimeAsync(5200);
    expect(await got).toBeNull();
    expect(other.closed).toBe(0);
  });

  it.each([['the answer lost', 'ack'], ['the question lost', 'ask']])('%s: its place is taken after a second, and it closes its form', async (_name, type) => {
    const { open } = browser({ drop: (message) => message.type === type });
    const a = open('a', { flush: () => new Promise(() => {}) });
    const pen = await a.form();
    expect(await open('b').form('takeOver')).not.toBeNull();
    await tick(20);
    expect([pen.closed, a.lost]).toEqual([1, [['draft']]]);
    expect(await heldNow()).toBe(1);
  });

  it('a refusal lost: the asker gives up after five seconds, and a second press asks again', async () => {
    let cut = true;
    const { open } = browser({ drop: (message) => cut && message.type === 'no' });
    let can = false;
    const a = open('a', { flush: async () => can });
    await a.form();
    const b = open('b');
    vi.useFakeTimers();
    const got = b.form('takeOver');
    await vi.advanceTimersByTimeAsync(5200);
    expect(await got).toBeNull();
    vi.useRealTimers();
    cut = false;
    can = true;
    expect(await b.form('takeOver')).not.toBeNull();
  });

  it('a question heard too late is left alone: a window that wakes writes nothing for it', async () => {
    const { open } = browser();
    let written = 0;
    const a = open('a', { flush: async () => { written += 1; return true; } });
    await a.form();
    a.end.onmessage({ data: { type: 'ask', id: 'x', at: Date.now() - 600 } });
    a.end.onmessage({ data: { type: 'ask', id: 5, at: Date.now() } });
    a.end.onmessage({ data: { type: 'ask', id: 'x' } });
    a.end.onmessage({ data: null });
    await tick();
    expect(written).toBe(0);
    expect(await heldNow()).toBe(1);
  });

  it('a Save that closed its own form says nothing', async () => {
    const { open } = browser();
    const a = open('a');
    await a.form('takePlace', { putAway: () => null });
    expect(await open('b').form('takeOver')).not.toBeNull();
    expect(a.lost).toEqual([]);
  });

  it('two windows ask at once: one ends with it', async () => {
    const { open } = browser();
    await open('a').form();
    vi.useFakeTimers();
    const both = Promise.all([open('b').form('takeOver'), open('c').form('takeOver')]);
    await vi.advanceTimersByTimeAsync(6000);
    // The second asks the first, whose words are kept; one form is left open.
    expect((await both).filter((one) => one && one.closed === 0)).toHaveLength(1);
  });
});

describe('a press while an answer is out', () => {
  it('waits for it, and is never let in beside the other form', async () => {
    const { open } = browser();
    const a = open('a');
    const pen = await a.form('takePlace', { saving: () => tick(300) });
    const b = open('b');
    const over = b.form('takeOver');
    await tick(50);
    const press = await b.form();
    expect(pen.closed).toBe(1);
    (await over).release();
    press.release();
    await tick(20);
    expect(await heldNow()).toBe(0);
    expect(await open('c').form()).not.toBeNull();
  });

  it('is refused with it', async () => {
    const { open } = browser();
    const a = open('a', { flush: async () => { await tick(100); return false; } });
    const pen = await a.form();
    const b = open('b');
    const over = b.form('takeOver');
    await tick(20);
    expect([await b.form(), await over, pen.closed]).toEqual([null, null, 0]);
  });

  it('two ask a sleeper, one after the other: the second asks the first, and its words are written', async () => {
    let wake;
    nodeLocks.request(PLACE, () => new Promise((resolve) => { wake = resolve; })).catch(() => {});
    closers.push(() => wake());
    await tick(20);
    const { open } = browser();
    let written = 0;
    const b = open('b', { flush: async () => { written += 1; return true; } });
    const first = b.form('takeOver');
    await tick(400);
    const second = await open('c').form('takeOver');
    expect([(await first).closed, written > 0, second !== null]).toEqual([1, true, true]);
  });
});

describe('the lock taken away', () => {
  const away = (keep) => nodeLocks.request(PLACE, { steal: true }, () => keep);

  it('nothing may be written until the forms are closed', async () => {
    const a = browser().open('a');
    const seen = [];
    await a.form('takePlace', { putAway: () => { seen.push(a.place.placeGone()); return { kind: 'draft' }; } });
    let end;
    away(new Promise((resolve) => { end = resolve; }));
    closers.push(() => end());
    await tick(20);
    expect(seen).toEqual([true]);
    expect(a.place.placeGone()).toBe(false);
    expect(a.lost).toEqual([['draft']]);
  });

  it('and free again with the store as it was (the back/forward cache): the form goes on, unsaid', async () => {
    const a = browser().open('a');
    const pen = await a.form('takePlace', { untouched: async () => true });
    await away();
    await tick(20);
    expect([pen.closed, a.lost, a.place.placeGone()]).toEqual([0, [], false]);
    expect(await heldNow()).toBe(1);
  });

  it('and free again with a press at the same moment: nothing is left held', async () => {
    const a = browser().open('a');
    const pen = await a.form('takePlace', { untouched: async () => true });
    await away();
    const other = await a.form();
    pen.release();
    other.release();
    await tick(1100);
    expect(await heldNow()).toBe(0);
  });

  it('and its form closed before the place is back: nothing is left held', async () => {
    let answer;
    const locks = {
      query: () => nodeLocks.query(),
      request: (name, options, act) =>
        answer === undefined || !options.ifAvailable ? nodeLocks.request(name, options, act) : new Promise((resolve) => (answer = resolve)).then(() => nodeLocks.request(name, options, act)),
    };
    const a = browser({ locks: () => locks }).open('a');
    const pen = await a.form('takePlace', { untouched: async () => true });
    answer = null;
    await away();
    await vi.waitFor(() => expect(answer).toBeTypeOf('function'));
    pen.release();
    answer();
    await tick(20);
    expect(await heldNow()).toBe(0);
  });

  // WebKit takes the lock of a page that is going, and the page's script still runs. What it asks for then is held for
  // the page that comes after, which has no form to let it go by.
  it('from a page that is going away asks for nothing', async () => {
    let asked = 0;
    const locks = { query: () => nodeLocks.query(), request: (...of) => { asked += 1; return nodeLocks.request(...of); } };
    const a = browser({ locks: () => locks }).open('a');
    await a.form('takePlace', { untouched: async () => true });
    a.place.leaving();
    await away();
    await tick(20);
    expect([asked, await heldNow()]).toEqual([1, 0]);
  });

  it('from a page kept in the back/forward cache waits until the page is back, and then the form goes on', async () => {
    const a = browser().open('a');
    const pen = await a.form('takePlace', { untouched: async () => true });
    a.place.leaving();
    await away();
    await tick(20);
    expect([await heldNow(), a.place.placeGone()]).toEqual([0, true]);
    a.place.back();
    await tick(20);
    expect([await heldNow(), pen.closed, a.lost, a.place.placeGone()]).toEqual([1, 0, [], false]);
  });

  it('and free again with another draft in the store: the form closes, unsaid', async () => {
    const a = browser().open('a');
    const pen = await a.form('takePlace', { untouched: async () => false });
    await away();
    await tick(20);
    expect([pen.closed, a.lost]).toEqual([1, []]);
    expect(await heldNow()).toBe(0);
  });
});
