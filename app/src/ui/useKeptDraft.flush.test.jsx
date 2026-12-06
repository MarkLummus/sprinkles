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
import { blankCreateDraft } from '../domain/draft.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Every saveDraft call, in order, with the hand to settle it.
let writes = [];
// Every deleteDraft call the test wants to settle by hand.
let deletes = [];
let roots = [];
// controls[versionId]: what the page of that writer can do.
let controls = {};

function Harness({ versionId }) {
  const writer = useDraftWriter(versionId, 'create');
  const [createDraft, setCreateDraft] = useState(() => blankCreateDraft({ recipeId: 'r-' + versionId, versionId, name: '' }));
  const penOpenedAtRef = useRef(null);
  useKeptDraft({
    writer,
    versionId,
    recipeId: 'r-' + versionId,
    batchId: undefined,
    version: null,
    batches: [],
    batchesLoaded: false,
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
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  await act(async () => {
    root.render(
      <StrictMode>
        {ids.map((id) => (
          <Harness key={id} versionId={id} />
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
