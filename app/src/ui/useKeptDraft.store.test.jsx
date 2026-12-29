// @vitest-environment jsdom
//
// Phase 17.1 (SYNC-06): what the draft writer does to the stored draft once another window may have it. Over the real
// repository on fake-indexeddb; "another window" is a write or a delete made straight on the repository.
import 'fake-indexeddb/auto';
import { act, useRef, useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { repository } from '../store/repository.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { flushAllKeptDrafts, useDraftWriter, useKeptDraft } from './useKeptDraft.js';
import { editingPlace } from './editingPlace.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let counter = 0;
let roots = [];
const nextId = () => `v-${(counter += 1)}`;
const payload = (versionId, name) => blankCreateDraft({ recipeId: `r-${versionId}`, versionId, name });
const recordOf = (versionId, name) =>
  buildDraftRecord({ versionId, kind: 'create', payload: payload(versionId, name), now: '2026-12-25T10:00:00.000Z' });
const stored = (versionId) => repository.getDraft(versionId);
const storedName = async (versionId) => (await stored(versionId))?.payload.name;

// A creation's page, as far as its draft goes. `kept`: the record it opens on. `clean`: the name that says what the
// version already says, so a draft with it is no record and a stored one is deleted (an edit, D-23).
function Harness({ page, versionId, kept, clean }) {
  const writer = useDraftWriter(versionId, 'create', kept);
  const [createDraft, setCreateDraft] = useState(() => payload(versionId, ''));
  const [cleanPayload] = useState(() => (clean === null ? null : payload(versionId, clean)));
  const penOpenedAtRef = useRef(null);
  const savingRef = useRef(null);
  const { draftRestoreDone } = useKeptDraft({
    savingRef,
    writer,
    versionId,
    recipeId: `r-${versionId}`,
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
  page.writer = writer;
  page.savingRef = savingRef;
  page.restored = draftRestoreDone;
  page.name = createDraft.name;
  page.set = (name) => setCreateDraft(payload(versionId, name));
  return null;
}

const pause = (ms) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
// Past the 250 ms debounce, the write included.
const debounce = () => pause(320);

async function until(done) {
  for (let i = 0; i < 200 && !done(); i += 1) await pause(5);
  expect(done()).toBeTruthy();
}

async function mount(versionId, { kept = null, clean = null, restore = true } = {}) {
  const page = { versionId };
  const container = document.createElement('div');
  const root = createRoot(container);
  const entry = { root };
  roots.push(entry);
  await act(async () => root.render(<Harness page={page} versionId={versionId} kept={kept} clean={clean} />));
  if (restore) await until(() => page.restored);
  page.type = (name) => act(async () => page.set(name));
  page.unmount = async () => {
    roots = roots.filter((one) => one !== entry);
    await act(async () => root.unmount());
  };
  return page;
}

// A page with 'Lemon' typed and written.
async function written(options) {
  const page = await mount(nextId(), options);
  await page.type('Lemon');
  await debounce();
  expect(await storedName(page.versionId)).toBe('Lemon');
  return page;
}

// A promise settled by hand.
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

// The store's saveDraft, held until `open`; `calls` counts the writes that reached it.
function gateSaves() {
  const gate = deferred();
  const real = repository.saveDraft.bind(repository);
  const spy = vi.spyOn(repository, 'saveDraft').mockImplementation((record) => gate.promise.then(() => real(record)));
  return { spy, open: () => gate.resolve(), fail: () => gate.reject(new Error('store down')) };
}

function hide() {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(async () => {
  vi.restoreAllMocks();
  for (const { root } of roots.splice(0)) await act(async () => root.unmount());
});

describe('a pen’s Save and its writer', () => {
  // The writer alone, as a pen holds it: the record is handed to it, with no effect to hand it another.
  async function penWriter() {
    const versionId = nextId();
    const page = { versionId };
    function Pen() {
      page.writer = useDraftWriter(versionId);
      return null;
    }
    const root = createRoot(document.createElement('div'));
    roots.push({ root });
    await act(async () => root.render(<Pen />));
    return page;
  }
  const words = (versionId, note) => ({ versionId, kind: 'record', payload: { note } });
  const saver = (versionId) => vi.fn(async () => (await stored(versionId)) ?? null);

  it('calls the save after the write that is out and the key inside the debounce, with the record they stored', async () => {
    const { versionId, writer } = await penWriter();
    const gate = gateSaves();
    writer.keepWaiting(words(versionId, 'first'));
    writer.flushInTime();
    writer.keepWaiting(words(versionId, 'second'));
    const save = saver(versionId);
    const done = writer.endWith(save);
    await pause(30);
    expect(save).not.toHaveBeenCalled();
    gate.open();
    expect(await done).toEqual(words(versionId, 'second'));
    expect(save.mock.calls).toEqual([[words(versionId, 'second')]]);
  });

  it('gives the save null with nothing kept', async () => {
    const { writer } = await penWriter();
    const save = vi.fn(async () => 'saved');
    expect(await writer.endWith(save)).toBe('saved');
    expect(save.mock.calls).toEqual([[null]]);
  });

  it('still runs the save after a write that was refused, with the record stored before it', async () => {
    const { versionId, writer } = await penWriter();
    writer.keepWaiting(words(versionId, 'first'));
    await writer.flushInTime();
    vi.spyOn(repository, 'saveDraft').mockResolvedValueOnce(false);
    writer.keepWaiting(words(versionId, 'second'));
    const save = saver(versionId);
    await writer.endWith(save);
    expect(save.mock.calls).toEqual([[words(versionId, 'first')]]);
  });

  it('the page’s flush writes the waiting words at once, and answers only when the Save has ended', async () => {
    const page = await written();
    const out = deferred();
    page.savingRef.current = out.promise;
    await page.type('Lemons');
    let answer;
    await act(async () => {
      flushAllKeptDrafts().then((all) => (answer = all));
    });
    await pause(50);
    expect([await storedName(page.versionId), answer]).toEqual(['Lemons', undefined]);
    await act(async () => out.resolve());
    await until(() => answer !== undefined);
    expect(answer).toBe(true);
  });
});

describe('a form put away for another window', () => {
  it('a waiting record is written by no flush, hidden page, pagehide or unmount', async () => {
    const page = await written();
    await page.type('Lemons');
    const before = await stored(page.versionId);
    const save = vi.spyOn(repository, 'saveDraft');
    const remove = vi.spyOn(repository, 'deleteDraft');
    expect(page.writer.putAwayDraft()).toBe(true);
    await act(async () => expect(await flushAllKeptDrafts()).toBe(true));
    await act(async () => {
      hide();
      window.dispatchEvent(new Event('pagehide'));
    });
    await debounce();
    await page.unmount();
    await pause(50);
    expect(save).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(await stored(page.versionId)).toEqual(before);
  });

  it('a write begun before it never reaches the store', async () => {
    const page = await written();
    await page.type('Lemons');
    const before = await stored(page.versionId);
    const save = vi.spyOn(repository, 'saveDraft');
    await act(async () => {
      const flushed = flushAllKeptDrafts();
      page.writer.putAwayDraft();
      await flushed;
    });
    expect(save).not.toHaveBeenCalled();
    expect(await stored(page.versionId)).toEqual(before);
    expect(await page.writer.untouched()).toBe(true);
  });

  it('a write that fails after it does not go back to waiting', async () => {
    const page = await written();
    await page.type('Lemons');
    const gate = gateSaves();
    let flushed;
    await act(async () => {
      flushed = flushAllKeptDrafts();
    });
    await until(() => gate.spy.mock.calls.length === 1);
    page.writer.putAwayDraft();
    await act(async () => {
      gate.fail();
      await flushed;
    });
    await act(async () => {
      await flushAllKeptDrafts();
    });
    expect(gate.spy).toHaveBeenCalledTimes(1);
  });

  it('the persist effect with no record deletes nothing', async () => {
    const page = await written({ clean: 'Plain' });
    const before = await stored(page.versionId);
    const remove = vi.spyOn(repository, 'deleteDraft');
    page.writer.putAwayDraft();
    await page.type('Plain');
    await debounce();
    expect(remove).not.toHaveBeenCalled();
    expect(await stored(page.versionId)).toEqual(before);
  });

  it('with its Save out, and the Save then failing: resumeDraft writes nothing and deletes nothing', async () => {
    const page = await written({ clean: 'Plain' });
    const before = await stored(page.versionId);
    const save = vi.spyOn(repository, 'saveDraft');
    const remove = vi.spyOn(repository, 'deleteDraft');
    const out = deferred();
    page.writer.endDraft(out.promise);
    page.writer.putAwayDraft();
    await page.type('Lemons');
    await act(async () => {
      out.reject(new Error('store down'));
      page.writer.resumeDraft();
    });
    await debounce();
    await page.type('Plain');
    await debounce();
    expect(save).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(await stored(page.versionId)).toEqual(before);
  });

  it('with its Cancel out, and the delete then failing: nothing is written back', async () => {
    const page = await written();
    await page.type('Lemons');
    const before = await stored(page.versionId);
    const save = vi.spyOn(repository, 'saveDraft');
    const gate = deferred();
    const remove = vi.spyOn(repository, 'deleteDraft').mockImplementation(() => gate.promise);
    let cancelled;
    await act(async () => {
      cancelled = page.writer.discardDraft({ final: true }).catch(() => 'failed');
    });
    await until(() => remove.mock.calls.length === 1);
    page.writer.putAwayDraft();
    await act(async () => {
      gate.reject(new Error('store down'));
      expect(await cancelled).toBe('failed');
    });
    await debounce();
    expect(save).not.toHaveBeenCalled();
    expect(await stored(page.versionId)).toEqual(before);
  });

  it('answers that a form whose draft says nothing of its own had no words', async () => {
    const page = await mount(nextId(), { clean: '' });
    await debounce();
    expect(page.writer.putAwayDraft()).toBe(false);
  });
});

describe('while the place is gone', () => {
  it('a flush answers false and keeps the record waiting; the next flush after it writes', async () => {
    const page = await written();
    const save = vi.spyOn(repository, 'saveDraft');
    const gone = vi.spyOn(editingPlace, 'placeGone').mockReturnValue(true);
    await page.type('Lemons');
    await act(async () => expect(await flushAllKeptDrafts()).toBe(false));
    expect(save).not.toHaveBeenCalled();
    expect(await storedName(page.versionId)).toBe('Lemon');
    gone.mockReturnValue(false);
    await act(async () => expect(await flushAllKeptDrafts()).toBe(true));
    expect(await storedName(page.versionId)).toBe('Lemons');
  });

  it('a form that goes clean deletes nothing', async () => {
    const page = await written({ clean: 'Plain' });
    const remove = vi.spyOn(repository, 'deleteDraft');
    vi.spyOn(editingPlace, 'placeGone').mockReturnValue(true);
    await page.type('Plain');
    await debounce();
    expect(remove).not.toHaveBeenCalled();
    expect(await storedName(page.versionId)).toBe('Lemon');
  });
});

describe('untouched: the store is as this writer left it', () => {
  it('after it wrote, and after it left nothing', async () => {
    const page = await mount(nextId(), { clean: '' });
    expect(await page.writer.untouched()).toBe(true);
    await page.type('Lemon');
    await debounce();
    expect(await page.writer.untouched()).toBe(true);
    await page.type('');
    await debounce();
    expect(await stored(page.versionId)).toBeUndefined();
    expect(await page.writer.untouched()).toBe(true);
  });

  it('after it restored', async () => {
    const versionId = nextId();
    await repository.saveDraft(recordOf(versionId, 'Kept'));
    const page = await mount(versionId);
    expect(await page.writer.untouched()).toBe(true);
  });

  it('waits for the write that is out, which the store may hold already', async () => {
    const page = await written();
    await page.type('Lemons');
    const answer = deferred();
    const real = repository.saveDraft.bind(repository);
    vi.spyOn(repository, 'saveDraft').mockImplementation((record) => real(record).then((kept) => answer.promise.then(() => kept)));
    await act(async () => {
      flushAllKeptDrafts();
    });
    await pause(30);
    expect(await storedName(page.versionId)).toBe('Lemons');
    const asked = page.writer.untouched();
    await pause(30);
    await act(async () => answer.resolve());
    expect(await asked).toBe(true);
  });

  it.each([
    ['written', (id) => repository.saveDraft(recordOf(id, 'Theirs'))],
    ['deleted', (id) => repository.deleteDraft(id, 'create')],
  ])('not after another window has %s the draft', async (_name, other) => {
    const page = await written();
    await act(async () => {
      await other(page.versionId);
    });
    expect(await page.writer.untouched()).toBe(false);
  });

  it('not after another window has written where it left nothing', async () => {
    const page = await mount(nextId(), { clean: '' });
    await repository.saveDraft(recordOf(page.versionId, 'Theirs'));
    expect(await page.writer.untouched()).toBe(false);
  });

  it('still after a write of its own failed', async () => {
    const page = await written();
    vi.spyOn(repository, 'saveDraft').mockRejectedValueOnce(new Error('store down'));
    await page.type('Lemons');
    await debounce();
    expect(await page.writer.untouched()).toBe(true);
  });
});

describe('a delete names the record this writer left', () => {
  it.each([
    ['a Save', (page) => page.writer.discardDraft()],
    ['a Cancel', (page) => page.writer.discardDraft({ final: true })],
    ['a form that goes clean', (page) => page.type('Plain')],
  ])('%s after another window has written the draft leaves that draft', async (_name, end) => {
    const page = await written({ clean: 'Plain' });
    await repository.saveDraft(recordOf(page.versionId, 'Theirs'));
    await act(async () => {
      await end(page);
    });
    await debounce();
    expect(await storedName(page.versionId)).toBe('Theirs');
  });

  const cancel = (page) =>
    act(async () => {
      await page.writer.discardDraft({ final: true });
    });

  it('Cancel ends a typed draft', async () => {
    const page = await written();
    await cancel(page);
    expect(await stored(page.versionId)).toBeUndefined();
  });

  it('Cancel ends a restored draft', async () => {
    const versionId = nextId();
    await repository.saveDraft(recordOf(versionId, 'Kept'));
    const page = await mount(versionId);
    expect(page.name).toBe('Kept');
    await cancel(page);
    expect(await stored(versionId)).toBeUndefined();
  });

  it('Cancel ends a draft whose last write failed', async () => {
    const page = await written();
    vi.spyOn(repository, 'saveDraft').mockRejectedValueOnce(new Error('store down'));
    await page.type('Lemons');
    await debounce();
    await cancel(page);
    expect(await stored(page.versionId)).toBeUndefined();
  });

  it('Cancel ends a draft with a write still out', async () => {
    const page = await written();
    await page.type('Lemons');
    const gate = gateSaves();
    await act(async () => {
      flushAllKeptDrafts();
    });
    let cancelled;
    await act(async () => {
      cancelled = page.writer.discardDraft({ final: true });
    });
    await pause(30);
    await act(async () => {
      gate.open();
      await cancelled;
    });
    await pause(30);
    expect(await stored(page.versionId)).toBeUndefined();
  });

  it('Cancel ends a creation cancelled before its first read has come back', async () => {
    const versionId = nextId();
    const record = recordOf(versionId, 'Kept');
    await repository.saveDraft(record);
    vi.spyOn(repository, 'getDraft').mockImplementationOnce(() => new Promise(() => {}));
    const page = await mount(versionId, { kept: record, restore: false });
    await cancel(page);
    expect(await stored(versionId)).toBeUndefined();
  });

  it('a name typed while the first read is out replaces the record it then names', async () => {
    const versionId = nextId();
    await repository.saveDraft(recordOf(versionId, 'Kept'));
    const out = deferred();
    const record = await stored(versionId);
    vi.spyOn(repository, 'getDraft').mockImplementationOnce(() => out.promise);
    const page = await mount(versionId, { restore: false });
    await page.type('Typed');
    await act(async () => out.resolve(record));
    await until(() => page.restored);
    await cancel(page);
    expect(await stored(versionId)).toBeUndefined();
  });
});
