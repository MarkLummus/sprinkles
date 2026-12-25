// @vitest-environment jsdom
//
// 15-13 (OFFL-02, D-05, T-15-42, T-15-43): the kept-draft writes can be waited on
// and trusted. flushAllKeptDrafts() resolves true only when every mounted writer's
// newest record is in the store, so the Update that reloads the page can believe
// it. Every write here is a promise the test settles by hand, so each race (a
// write already out, a refusal, a failure, typing during a flush, a save or a
// final discard in progress, an unmount) is shown case by case.
import { StrictMode, act, useRef, useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';

const repo = vi.hoisted(() => ({
  getDraft: vi.fn(),
  saveDraft: vi.fn(),
  deleteDraft: vi.fn(),
}));

vi.mock('../store/repository.js', () => ({
  repository: {
    getDraft: repo.getDraft,
    saveDraft: repo.saveDraft,
    deleteDraft: repo.deleteDraft,
  },
}));

import { flushAllKeptDrafts, useDraftWriter, useKeptDraft } from './useKeptDraft.js';
import { editingPlace } from './editingPlace.js';
import { blankCreateDraft } from '../domain/draft.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Every saveDraft call, in order, with the hand to settle it.
let writes = [];
// Every deleteDraft call the test wants to settle by hand.
let deletes = [];
let roots = [];
// controls[versionId]: what the page of that writer can do.
let controls = {};

// `clean`: a name whose draft equals what the version already says, so typing it
// leaves no record to keep and the stored one is deleted (an edit, D-23).
function Harness({ versionId, clean = null }) {
  const writer = useDraftWriter(versionId, 'create', { versionId, kind: 'create' });
  const [createDraft, setCreateDraft] = useState(() => blankCreateDraft({ recipeId: 'r-' + versionId, versionId, name: '' }));
  const penOpenedAtRef = useRef(null);
  const [cleanPayload] = useState(() => (clean === null ? null : blankCreateDraft({ recipeId: 'r-' + versionId, versionId, name: clean })));
  useKeptDraft({
    writer,
    versionId,
    recipeId: 'r-' + versionId,
    batchId: undefined,
    version: null,
    batches: [],
    loadFailed: false,
    mode: 'reading',
    amendingBatchId: null,
    penDraft: null,
    draft: null,
    amendBaseline: null,
    amendOpener: null,
    penOpenedAtRef,
    onRestorePlan: () => {},
    onRestoreRecord: () => {},
    creating: true,
    cleanPayload,
    createDraft,
    onRestoreCreate: setCreateDraft,
    onPageStatus: () => {},
    navigate: () => {},
  });
  controls[versionId] = {
    type: (name) => setCreateDraft(blankCreateDraft({ recipeId: 'r-' + versionId, versionId, name })),
    endDraft: writer.endDraft,
    resumeDraft: writer.resumeDraft,
    discardDraft: writer.discardDraft,
  };
  return null;
}

async function settleMicrotasks() {
  for (let i = 0; i < 10; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await Promise.resolve();
    });
  }
}

// Mounts one writer per id, side by side, and lets each restore (nothing stored).
async function mount(...ids) {
  return mountWith({}, ...ids);
}

async function mountWith(props, ...ids) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  await act(async () => {
    root.render(
      <StrictMode>
        {ids.map((id) => (
          <Harness key={id} versionId={id} {...props} />
        ))}
      </StrictMode>,
    );
  });
  await settleMicrotasks();
  return root;
}

async function unmount(root) {
  await act(async () => root.unmount());
  const entry = roots.find((r) => r.root === root);
  entry.container.remove();
  roots = roots.filter((r) => r !== entry);
}

async function type(id, name) {
  await act(async () => {
    controls[id].type(name);
  });
}

// The 250 ms debounce firing, and the write it starts reaching saveDraft.
async function debounce() {
  await act(async () => {
    vi.advanceTimersByTime(250);
  });
  await settleMicrotasks();
}

async function settle(write, how) {
  await act(async () => {
    if (how === 'reject') write.reject(new Error('store down'));
    else write.resolve(how);
  });
  await settleMicrotasks();
}

// Starts flushAllKeptDrafts() and reports whether it has resolved, and to what.
function startFlushAll() {
  const state = { done: false, value: undefined };
  state.promise = flushAllKeptDrafts().then((value) => {
    state.done = true;
    state.value = value;
    return value;
  });
  return state;
}

function deferred() {
  const d = {};
  d.promise = new Promise((resolve, reject) => {
    d.resolve = resolve;
    d.reject = reject;
  });
  return d;
}

beforeEach(() => {
  writes = [];
  deletes = [];
  controls = {};
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  repo.getDraft.mockReset();
  repo.saveDraft.mockReset();
  repo.deleteDraft.mockReset();
  repo.getDraft.mockResolvedValue(null);
  repo.saveDraft.mockImplementation(
    (record) =>
      new Promise((resolve, reject) => {
        writes.push({ record, resolve, reject });
      }),
  );
  repo.deleteDraft.mockImplementation(() => {
    const d = deferred();
    deletes.push(d);
    return d.promise;
  });
});

afterEach(async () => {
  for (const { root } of [...roots]) {
    // eslint-disable-next-line no-await-in-loop
    await unmount(root);
  }
  // The unmount flushes may have started writes. Settle every write and delete
  // still out, so no module-level promise outlives the test that made it.
  for (let pass = 0; pass < 3; pass += 1) {
    for (const write of writes) write.resolve(true);
    for (const d of deletes) d.resolve(true);
    // eslint-disable-next-line no-await-in-loop
    await settleMicrotasks();
  }
  vi.useRealTimers();
});

describe('flushAllKeptDrafts waits for a write that is already out (T-15-42)', () => {
  it('resolves true at once when no writer is mounted, having written nothing', async () => {
    await expect(flushAllKeptDrafts()).resolves.toBe(true);
    expect(repo.saveDraft).not.toHaveBeenCalled();
  });

  it('does not resolve while the debounce write is out, then resolves true when it settles true', async () => {
    await mount('v-a');
    await debounce();
    expect(writes).toHaveLength(1);

    const flush = startFlushAll();
    await settleMicrotasks();
    expect(flush.done).toBe(false);

    await settle(writes[0], true);
    expect(flush.done).toBe(true);
    expect(flush.value).toBe(true);
  });

  it('resolves false when the write it waits for was refused', async () => {
    await mount('v-a');
    await debounce();

    const flush = startFlushAll();
    await settleMicrotasks();
    expect(flush.done).toBe(false);

    await settle(writes[0], false);
    expect(flush.value).toBe(false);
  });

  it('resolves false, with no unhandled rejection, when the write it waits for fails', async () => {
    await mount('v-a');
    await debounce();

    const flush = startFlushAll();
    await settleMicrotasks();
    await settle(writes[0], 'reject');
    expect(flush.value).toBe(false);
  });

  it('a fire-and-forget flush whose write fails raises no unhandled rejection', async () => {
    await mount('v-a');
    await debounce();
    await settle(writes[0], 'reject');
    // Vitest fails the run on an unhandled rejection; reaching here is the proof.
    expect(writes).toHaveLength(1);
  });

  it('chains writes: a write starts only after the one before it has settled', async () => {
    await mount('v-a');
    await debounce();
    expect(writes).toHaveLength(1);

    await type('v-a', 'Lemon');
    await act(async () => {
      window.dispatchEvent(new Event('pagehide'));
    });
    await settleMicrotasks();
    // The first write is still out, so the second has not begun.
    expect(writes).toHaveLength(1);

    await settle(writes[0], true);
    expect(writes).toHaveLength(2);
    expect(writes[1].record.payload.name).toBe('Lemon');
  });
});

describe('a refused or failed record stays retryable (T-15-42)', () => {
  it('writes the same record again on the next flush, with no new typing, after a refusal', async () => {
    await mount('v-a');
    await debounce();
    const first = startFlushAll();
    await settle(writes[0], false);
    expect(first.value).toBe(false);

    const second = startFlushAll();
    await settleMicrotasks();
    expect(writes).toHaveLength(2);
    expect(writes[1].record).toBe(writes[0].record);
    expect(second.done).toBe(false);

    await settle(writes[1], true);
    expect(second.value).toBe(true);
  });

  it('writes the same record again after a failed write too', async () => {
    await mount('v-a');
    await debounce();
    const first = startFlushAll();
    await settle(writes[0], 'reject');
    expect(first.value).toBe(false);

    const second = startFlushAll();
    await settleMicrotasks();
    expect(writes).toHaveLength(2);
    expect(writes[1].record).toBe(writes[0].record);
    await settle(writes[1], true);
    expect(second.value).toBe(true);
  });

  it('never goes backwards: a newer record that arrived while the write was out is the one retried', async () => {
    await mount('v-a');
    await debounce();
    await type('v-a', 'Lemon');
    await settle(writes[0], false);
    // The refused record is older than 'Lemon', so it is not put back.
    const flush = startFlushAll();
    await settleMicrotasks();
    expect(writes).toHaveLength(2);
    expect(writes[1].record.payload.name).toBe('Lemon');
    await settle(writes[1], true);
    expect(flush.value).toBe(true);
    // Nothing older is left waiting.
    await expect(flushAllKeptDrafts()).resolves.toBe(true);
    expect(writes).toHaveLength(2);
  });
});

describe('a refused record is not put back over a draft that went clean (T-15-42)', () => {
  it('writes nothing older once the page cleared the draft while the write was out', async () => {
    await mountWith({ clean: 'Base' }, 'v-a');
    await type('v-a', 'Lemon');
    await debounce();
    expect(writes).toHaveLength(1);
    // The maker types back to what the version already says: the stored draft is deleted.
    await type('v-a', 'Base');
    await settle(writes[0], false);

    const flush = startFlushAll();
    await settleMicrotasks();
    expect(writes).toHaveLength(1);
    expect(flush.value).toBe(true);
  });
});

describe('typing during a flush is drained (T-15-42)', () => {
  it('writes a record handed over while the first round was out, in a second round', async () => {
    await mount('v-a');
    await debounce();
    const flush = startFlushAll();
    await settleMicrotasks();
    await type('v-a', 'Lemon');
    await settle(writes[0], true);
    // The first round ended with a newer record handed over: a second round writes it.
    expect(flush.done).toBe(false);
    expect(writes).toHaveLength(2);
    expect(writes[1].record.payload.name).toBe('Lemon');

    await settle(writes[1], true);
    expect(flush.value).toBe(true);
    expect(repo.saveDraft.mock.calls.at(-1)[0].payload.name).toBe('Lemon');
  });

  it('resolves false when the typing never stops for five rounds', async () => {
    await mount('v-a');
    await debounce();
    const flush = startFlushAll();
    await settleMicrotasks();
    for (let round = 1; round <= 5; round += 1) {
      // eslint-disable-next-line no-await-in-loop
      await type('v-a', `Lemon ${round}`);
      // eslint-disable-next-line no-await-in-loop
      await settle(writes[round - 1], true);
    }
    expect(writes).toHaveLength(5);
    expect(flush.done).toBe(true);
    expect(flush.value).toBe(false);
  });
});

describe('an ended writer is accounted for (T-15-43)', () => {
  it('waits for a save in progress, and resolves true when the save succeeded and owns the record', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    const save = deferred();
    await act(async () => {
      controls['v-a'].endDraft(save.promise);
    });

    const flush = startFlushAll();
    await settleMicrotasks();
    expect(flush.done).toBe(false);

    await act(async () => {
      save.resolve({ saved: true });
    });
    await settleMicrotasks();
    expect(flush.value).toBe(true);
    expect(writes).toHaveLength(0);
  });

  it('after a refused save, resolves with the result of writing the held record back', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    const save = deferred();
    await act(async () => {
      controls['v-a'].endDraft(save.promise);
      // The page's own continuation after its await, as CreationPage has it.
      save.promise.then(() => controls['v-a'].resumeDraft());
    });

    const flush = startFlushAll();
    await settleMicrotasks();
    expect(flush.done).toBe(false);

    await act(async () => {
      save.resolve({ saved: false });
    });
    await settleMicrotasks();
    expect(writes).toHaveLength(1);
    expect(writes[0].record.payload.name).toBe('Lemon');
    expect(flush.done).toBe(false);

    await settle(writes[0], false);
    expect(flush.value).toBe(false);
  });

  it('after a refused save whose write-back succeeds, resolves true', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    const save = deferred();
    await act(async () => {
      controls['v-a'].endDraft(save.promise);
      save.promise.then(() => controls['v-a'].resumeDraft());
    });
    const flush = startFlushAll();
    await act(async () => {
      save.resolve({ saved: false });
    });
    await settleMicrotasks();
    await settle(writes[0], true);
    expect(flush.value).toBe(true);
  });

  it('after a failed save resolves false, never true', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    const save = deferred();
    await act(async () => {
      controls['v-a'].endDraft(save.promise);
      save.promise.catch(() => {});
    });
    const flush = startFlushAll();
    await act(async () => {
      save.reject(new Error('store down'));
    });
    await settleMicrotasks();
    expect(flush.value).toBe(false);
  });

  it('an end with no save promise is never read as written', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    await act(async () => {
      controls['v-a'].endDraft();
    });
    await expect(flushAllKeptDrafts()).resolves.toBe(false);
  });

  it('waits for a final discard’s delete, and resolves true when it succeeded', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    await act(async () => {
      controls['v-a'].discardDraft({ final: true });
    });
    const flush = startFlushAll();
    await settleMicrotasks();
    expect(flush.done).toBe(false);

    await act(async () => {
      deletes.at(-1).resolve(true);
    });
    await settleMicrotasks();
    expect(flush.value).toBe(true);
    expect(writes).toHaveLength(0);
  });

  it('when the final discard’s delete failed, writes the record back and resolves with that write’s result', async () => {
    await mount('v-a');
    await type('v-a', 'Lemon');
    await act(async () => {
      controls['v-a'].discardDraft({ final: true }).catch(() => {});
    });
    const flush = startFlushAll();
    await settleMicrotasks();

    await act(async () => {
      deletes.at(-1).reject(new Error('store down'));
    });
    await settleMicrotasks();
    expect(writes).toHaveLength(1);
    expect(writes[0].record.payload.name).toBe('Lemon');
    expect(flush.done).toBe(false);

    await settle(writes[0], true);
    expect(flush.value).toBe(true);
  });
});

describe('a writer that unmounts is still waited for (T-15-42)', () => {
  it('flushAllKeptDrafts waits for the final write of a writer that just unmounted', async () => {
    const root = await mount('v-a');
    await type('v-a', 'Lemon');
    await unmount(root);
    expect(writes).toHaveLength(1);
    expect(writes[0].record.payload.name).toBe('Lemon');

    const flush = startFlushAll();
    await settleMicrotasks();
    expect(flush.done).toBe(false);

    await settle(writes[0], true);
    expect(flush.value).toBe(true);
  });
});

describe('several writers share one answer (T-15-42)', () => {
  it('resolves false when one of two writers is refused', async () => {
    await mount('v-a', 'v-b');
    await debounce();
    expect(writes).toHaveLength(2);

    const flush = startFlushAll();
    await settle(writes[0], true);
    expect(flush.done).toBe(false);
    await settle(writes[1], false);
    expect(flush.value).toBe(false);
  });

  it('resolves true when both are written', async () => {
    await mount('v-a', 'v-b');
    await debounce();
    const flush = startFlushAll();
    await settle(writes[0], true);
    await settle(writes[1], true);
    expect(flush.value).toBe(true);
  });
});

// Phase 17.1: a window that hung may have lost the place without knowing. Every way to write asks the lock list first
// when the write is late, and none does when it is not.
describe('a write in time, and a late one (17.1)', () => {
  const real = Date.now;
  let ahead = 0;
  let answer = null;
  beforeEach(() => {
    ahead = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => real() + ahead);
    vi.spyOn(editingPlace, 'look').mockImplementation(() => {
      answer = deferred();
      return answer.promise;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const ways = {
    'the debounce': () => vi.advanceTimersByTime(250),
    'a hidden page': () => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    },
    pagehide: () => window.dispatchEvent(new Event('pagehide')),
    'the unmount': (root) => act(() => root.unmount()),
    'flushAllKeptDrafts': () => void flushAllKeptDrafts(),
  };
  async function typed() {
    const root = await mount('v-a');
    await debounce();
    await settle(writes[0], true);
    writes = [];
    await type('v-a', 'Lemon');
    return root;
  }

  it.each(Object.entries(ways))('%s in time writes in the same task and asks nobody', async (_name, way) => {
    const root = await typed();
    way(root);
    // Microtasks only: nothing here lets another task run.
    for (let i = 0; i < 5; i += 1) await null;
    expect(writes.map((write) => write.record.payload.name)).toEqual(['Lemon']);
    expect(editingPlace.look).not.toHaveBeenCalled();
  });

  it.each(Object.entries(ways))('%s late asks first, and writes nothing when the place has gone', async (_name, way) => {
    const root = await typed();
    ahead = 3000;
    way(root);
    await settleMicrotasks();
    expect(writes).toHaveLength(0);
    vi.spyOn(editingPlace, 'placeGone').mockReturnValue(true);
    answer.resolve();
    await settleMicrotasks();
    expect(writes).toHaveLength(0);
  });

  it.each(Object.entries(ways))('%s late writes once the answer is that it still has the place', async (_name, way) => {
    const root = await typed();
    ahead = 3000;
    way(root);
    await settleMicrotasks();
    answer.resolve();
    await settleMicrotasks();
    expect(writes.map((write) => write.record.payload.name)).toEqual(['Lemon']);
  });

  it('a key pressed while the window hung makes the write no less late', async () => {
    await typed();
    ahead = 3000;
    await type('v-a', 'Lemons');
    ways.pagehide();
    await settleMicrotasks();
    expect(writes).toHaveLength(0);
    expect(editingPlace.look).toHaveBeenCalledTimes(1);
  });

  it('a record that a failed write gave back is not late: leaving the page writes it at once', async () => {
    await typed();
    await debounce();
    await settle(writes[0], 'reject');
    ahead = 60000;
    ways.pagehide();
    await settleMicrotasks();
    expect(writes).toHaveLength(2);
    expect(editingPlace.look).not.toHaveBeenCalled();
  });
});
