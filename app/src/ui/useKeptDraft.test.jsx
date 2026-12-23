// @vitest-environment jsdom
//
// 08-04 (D-10, Phase 8 Pitfall 2): the kept-draft restore runs once under
// React.StrictMode, proven where it can be told apart. A page-level mount
// cannot tell whether the started-ref guard exists, because the records are
// not loaded at mount; here the version and its batches are present at the
// first render, so the effect runs twice and only the guard stops the second
// read. The harness stands in for the page's wiring: its onRestorePlan opens
// the pen the way the shell's restorePlan does (mode developing, the payload
// as penDraft), so the persist effect keeps the restored pen instead of
// deleting it as clean.
import { StrictMode, act, useRef, useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';

// The write methods past the three drafts ones exist only so the create
// tests can prove a create draft never calls them (D-18, T-09-09).
const repo = vi.hoisted(() => ({
  getDraft: vi.fn(),
  saveDraft: vi.fn(),
  deleteDraft: vi.fn(),
  saveVersion: vi.fn(),
  createVersion: vi.fn(),
  saveRecipe: vi.fn(),
  putAll: vi.fn(),
  putAllRecipes: vi.fn(),
  saveBatch: vi.fn(),
}));

vi.mock('../store/repository.js', () => ({
  repository: {
    getDraft: repo.getDraft,
    saveDraft: repo.saveDraft,
    deleteDraft: repo.deleteDraft,
    saveVersion: repo.saveVersion,
    createVersion: repo.createVersion,
    saveRecipe: repo.saveRecipe,
    putAll: repo.putAll,
    putAllRecipes: repo.putAllRecipes,
    saveBatch: repo.saveBatch,
  },
}));

import { DRAFT_KEPT_STATUS, useDraftWriter, useKeptDraft } from './useKeptDraft.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { nextStepKey } from '../domain/stepKeys.js';
import { penDraftFromVersion } from '../domain/penDraft.js';
import { draftFromBatch } from '../domain/recordDraft.js';
import { notebookPath } from './notebookPaths.js';
import { oliveOilVersion } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const OPENED_AT = '2026-10-10T08:00:00.000Z';
const WRITTEN_AT = '2026-10-10T08:05:00.000Z';

const restorePlanSpy = vi.fn();
const onRestoreRecord = vi.fn();
const onRestoreCreate = vi.fn();
const onPageStatus = vi.fn();
const navigate = vi.fn();

let renders = [];
let current = null;
let controls = null;

function Harness(props) {
  const writer = useDraftWriter(props.versionId);
  const [mode, setMode] = useState('reading');
  const [penDraft, setPenDraft] = useState(null);
  const penOpenedAtRef = useRef(null);
  const { draftRestoreDone, heldPlan, planGuard, draftSettled } = useKeptDraft({
    writer,
    versionId: props.versionId,
    recipeId: props.recipeId,
    batchId: props.batchId,
    version: props.version,
    batches: props.batches,
    catalog: SEED_CATALOG,
    batchesLoaded: props.batchesLoaded,
    loadFailed: props.loadFailed,
    mode,
    amendingBatchId: null,
    penDraft,
    draft: null,
    amendBaseline: null,
    amendOpener: null,
    penOpenedAtRef,
    onRestorePlan(payload, penOpenedAt) {
      restorePlanSpy(payload, penOpenedAt);
      setPenDraft(payload);
      penOpenedAtRef.current = penOpenedAt;
      setMode('developing');
    },
    onRestoreRecord,
    keepPlanShut: props.keepPlanShut,
    keepDraftShut: props.keepDraftShut,
    onPageStatus,
    navigate,
  });
  controls = {
    // Stands in for the shell's Develop opener: the same three writes onRestorePlan makes.
    openPlanPen(payload, openedAt) {
      penOpenedAtRef.current = openedAt;
      setPenDraft(payload);
      setMode('developing');
    },
    setPenDraft,
    setMode,
    discardDraft: writer.discardDraft,
  };
  renders.push({ mode, penDraft, draftRestoreDone, heldPlan, planGuard, draftSettled });
  return null;
}

async function flush() {
  for (let i = 0; i < 10; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await Promise.resolve();
    });
  }
}

async function mountStrict(batches, { keepPlanShut, keepDraftShut, batchesLoaded = true } = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const draw = (shut) => (
    <StrictMode>
      <Harness
        versionId={oliveOilVersion.id}
        recipeId={oliveOilVersion.recipeId}
        version={oliveOilVersion}
        batches={batches}
        batchId={undefined}
        batchesLoaded={batchesLoaded}
        loadFailed={false}
        keepPlanShut={shut}
        keepDraftShut={keepDraftShut}
      />
    </StrictMode>
  );
  current = { container, root, draw };
  await act(async () => {
    root.render(draw(keepPlanShut));
  });
  await flush();
}

// Re-renders the mounted harness with a new keepPlanShut: the window crossing 724.
async function setKeepPlanShut(shut) {
  await act(async () => {
    current.root.render(current.draw(shut));
  });
  await flush();
}

beforeEach(() => {
  renders = [];
  repo.getDraft.mockReset();
  repo.saveDraft.mockReset();
  repo.deleteDraft.mockReset();
  repo.saveDraft.mockResolvedValue(undefined);
  repo.deleteDraft.mockResolvedValue(undefined);
  for (const name of ['saveVersion', 'createVersion', 'saveRecipe', 'putAll', 'putAllRecipes', 'saveBatch']) {
    repo[name].mockReset();
  }
  onRestoreCreate.mockClear();
  restorePlanSpy.mockClear();
  onRestoreRecord.mockClear();
  onPageStatus.mockClear();
  navigate.mockClear();
});

afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  vi.useRealTimers();
});

describe('useKeptDraft restores once under React.StrictMode (D-10)', () => {
  it('reads this version’s kept draft once and restores it once when the version and batches are there at mount', async () => {
    const payload = { ...penDraftFromVersion(oliveOilVersion), versionLabel: 'hook strict' };
    const record = buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'plan',
      payload,
      penOpenedAt: OPENED_AT,
      now: WRITTEN_AT,
    });
    repo.getDraft.mockResolvedValue(structuredClone(record));

    await mountStrict([]);

    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    expect(repo.getDraft).toHaveBeenCalledWith(oliveOilVersion.id);
    expect(restorePlanSpy).toHaveBeenCalledTimes(1);
    expect(restorePlanSpy).toHaveBeenCalledWith(payload, OPENED_AT);
    expect(onPageStatus).toHaveBeenCalledTimes(1);
    expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
    const last = renders[renders.length - 1];
    expect(last.draftRestoreDone).toBe(true);
    expect(last.mode).toBe('developing');
    expect(last.penDraft).toEqual(payload);
    // The restored pen is open and dirty, so persist keeps the stored record.
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  it('hands a Correct draft to its own batch’s address and leaves draftRestoreDone false', async () => {
    const baseline = draftFromBatch(augustSecondBatch);
    const record = buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'amend',
      payload: { ...structuredClone(baseline), note: 'a little firmer than I wrote' },
      amendingBatchId: augustSecondBatch.id,
      amendBaseline: baseline,
      amendOpener: 'correct',
      now: WRITTEN_AT,
    });
    repo.getDraft.mockResolvedValue(structuredClone(record));

    await mountStrict([augustSecondBatch]);

    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    expect(repo.getDraft).toHaveBeenCalledWith(oliveOilVersion.id);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(
      notebookPath(oliveOilVersion.recipeId, oliveOilVersion.id, augustSecondBatch.id),
      { replace: true },
    );
    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(onRestoreRecord).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    const last = renders[renders.length - 1];
    expect(last.draftRestoreDone).toBe(false);
    expect(last.mode).toBe('reading');
  });

  // Plan 09-15 (D-02): a kept record draft is checked against the page's
  // catalog, so one that marks a core scale restores only because the hook
  // passes the catalog on (with none the check throws and the restore ends).
  it('restores a kept record draft that marks a core scale, checking it against the catalog', async () => {
    const payload = { ...draftFromBatch(augustSecondBatch), churnDate: '2026-10-11', marks: { hardness: 3 } };
    const record = buildDraftRecord({ versionId: oliveOilVersion.id, kind: 'record', payload, now: WRITTEN_AT });
    repo.getDraft.mockResolvedValue(structuredClone(record));

    await mountStrict([]);

    expect(onRestoreRecord).toHaveBeenCalledTimes(1);
    expect(onRestoreRecord).toHaveBeenCalledWith(expect.objectContaining({ kind: 'record' }));
    expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
  });
});

describe('a pen opened while the read is out owns the stored draft (bug-stale-draft-survives-pen-opened-during-read)', () => {
  const OPENED_DURING_READ = '2026-10-10T09:00:00.000Z';
  const typed = { ...penDraftFromVersion(oliveOilVersion), versionLabel: 'typed during the read' };
  const stored = buildDraftRecord({
    versionId: oliveOilVersion.id,
    kind: 'plan',
    payload: { ...penDraftFromVersion(oliveOilVersion), versionLabel: 'kept from last visit' },
    penOpenedAt: OPENED_AT,
    now: WRITTEN_AT,
  });

  async function openPenDuringRead() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    let resolveRead;
    repo.getDraft.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRead = resolve;
        }),
    );

    await mountStrict([]);
    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    expect(renders[renders.length - 1].draftRestoreDone).toBe(false);

    await act(async () => {
      controls.openPlanPen(typed, OPENED_DURING_READ);
    });
    await act(async () => {
      resolveRead(structuredClone(stored));
    });
    await flush();

    const last = renders[renders.length - 1];
    expect(last.draftRestoreDone).toBe(true);
    expect(last.mode).toBe('developing');
    expect(last.penDraft).toEqual(typed);
    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    expect(repo.saveDraft).not.toHaveBeenCalled();
  }

  it('deletes the stored draft once when that pen is cleared back to clean', async () => {
    await openPenDuringRead();

    await act(async () => {
      controls.setPenDraft(penDraftFromVersion(oliveOilVersion));
    });
    await flush();

    expect(repo.deleteDraft).toHaveBeenCalledTimes(1);
    expect(repo.deleteDraft).toHaveBeenCalledWith(oliveOilVersion.id, 'pen');
    expect(repo.saveDraft).not.toHaveBeenCalled();
  });

  it('writes that pen over the stored draft after the debounce while it stays dirty', async () => {
    await openPenDuringRead();

    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await flush();

    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    const saved = repo.saveDraft.mock.calls[0][0];
    expect(saved.versionId).toBe(oliveOilVersion.id);
    expect(saved.kind).toBe('plan');
    expect(saved.payload).toEqual(typed);
    expect(saved.penOpenedAt).toBe(OPENED_DURING_READ);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });
});

// Phase 9 plan 04 (D-18, RESEARCH Pitfall 12): a create draft is kept through
// the same hook with no version and no batches. A harness that passed a
// version would pass without exercising the creating path, so this one passes
// version null and batchesLoaded false, like Phase 10's editor at mount.
let createControls = null;
let createRenders = [];

function CreateHarness({ initial }) {
  const writer = useDraftWriter('v-new', 'create');
  const [createDraft, setCreateDraft] = useState(initial);
  const penOpenedAtRef = useRef(null);
  const { draftRestoreDone } = useKeptDraft({
    writer,
    versionId: 'v-new',
    recipeId: 'r-new',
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
    onRestorePlan: restorePlanSpy,
    onRestoreRecord,
    creating: true,
    createDraft,
    onRestoreCreate(payload) {
      onRestoreCreate(payload);
      setCreateDraft(payload);
    },
    onPageStatus,
    navigate,
  });
  createControls = { setCreateDraft, discardDraft: writer.discardDraft, endDraft: writer.endDraft, resumeDraft: writer.resumeDraft };
  createRenders.push({ createDraft, draftRestoreDone });
  return null;
}

async function mountCreate(initial) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <StrictMode>
        <CreateHarness initial={initial} />
      </StrictMode>,
    );
  });
  await flush();
}

async function unmountCurrent() {
  await act(async () => current.root.unmount());
  current.container.remove();
  current = null;
}

function blankCreate(name = '') {
  return blankCreateDraft({ recipeId: 'r-new', versionId: 'v-new', name });
}

function createRecordOf(payload) {
  return buildDraftRecord({ versionId: 'v-new', kind: 'create', payload, now: WRITTEN_AT });
}

const HALF_SCALE = { key: 'scale-a', name: 'Bo', low: '', high: '', kind: '', group: 'declared' };

function expectNoVersionRecipeOrBatchWrite() {
  for (const name of ['saveVersion', 'createVersion', 'saveRecipe', 'putAll', 'putAllRecipes', 'saveBatch']) {
    expect(repo[name]).not.toHaveBeenCalled();
  }
}

describe('a create draft is kept through the same hook with no version (D-18)', () => {
  beforeEach(() => {
    createRenders = [];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  it('reads once under StrictMode and restores a name-only draft once, with version null and batches not loaded', async () => {
    const payload = { recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' };
    repo.getDraft.mockResolvedValue(createRecordOf(payload));

    await mountCreate(blankCreate());

    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    expect(repo.getDraft).toHaveBeenCalledWith('v-new');
    expect(onRestoreCreate).toHaveBeenCalledTimes(1);
    expect(onRestoreCreate).toHaveBeenCalledWith(payload);
    expect(onPageStatus).toHaveBeenCalledTimes(1);
    expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
    expect(createRenders[createRenders.length - 1].draftRestoreDone).toBe(true);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    expectNoVersionRecipeOrBatchWrite();
  });

  it('restores a half-made draft, a scale with blank words included, and does not delete it', async () => {
    const payload = { ...blankCreate('Lemon'), scales: [HALF_SCALE], problems: ['', ''] };
    repo.getDraft.mockResolvedValue(createRecordOf(payload));

    await mountCreate(blankCreate());

    expect(onRestoreCreate).toHaveBeenCalledTimes(1);
    expect(onRestoreCreate).toHaveBeenCalledWith(payload);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  it('deletes a stored create draft that does not fit and restores nothing', async () => {
    repo.getDraft.mockResolvedValue(createRecordOf({ recipeId: 'r-new', versionId: 'v-new', name: 'Lemon', machine: {} }));

    await mountCreate(blankCreate());

    expect(onRestoreCreate).not.toHaveBeenCalled();
    expect(repo.deleteDraft).toHaveBeenCalledTimes(1);
    expect(repo.deleteDraft).toHaveBeenCalledWith('v-new', 'create');
    expect(createRenders[createRenders.length - 1].draftRestoreDone).toBe(true);

    // A mounted creation is always kept (D-04a): once the restore has settled
    // the harness's own payload is written 250 ms later. Production never
    // mounts an unfit draft; CreationRoute filters with draftMatchesCreate.
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await flush();
    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    expect(repo.saveDraft.mock.calls[0][0].payload).toEqual(blankCreate());
  });

  it('writes a create record 250 ms after the last change, and no version, recipe or batch', async () => {
    repo.getDraft.mockResolvedValue(null);
    await mountCreate(blankCreate());
    expect(repo.saveDraft).not.toHaveBeenCalled();

    await act(async () => {
      createControls.setCreateDraft(blankCreate('Lem'));
    });
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    await act(async () => {
      createControls.setCreateDraft(blankCreate('Lemon'));
    });
    await act(async () => {
      vi.advanceTimersByTime(249);
    });
    await flush();
    expect(repo.saveDraft).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    await flush();

    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    const saved = repo.saveDraft.mock.calls[0][0];
    expect(saved.kind).toBe('create');
    expect(saved.versionId).toBe('v-new');
    expect(saved.payload.name).toBe('Lemon');
    expectNoVersionRecipeOrBatchWrite();
  });

  it('writes the waiting record when the page unmounts inside the debounce', async () => {
    repo.getDraft.mockResolvedValue(null);
    await mountCreate(blankCreate());

    await act(async () => {
      createControls.setCreateDraft(blankCreate('Lemon'));
    });
    expect(repo.saveDraft).not.toHaveBeenCalled();
    await unmountCurrent();
    await flush();

    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    expect(repo.saveDraft.mock.calls[0][0].kind).toBe('create');
    expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemon');
  });

  it('overwrites the stored record with the cleared payload when a creation is set back to blank, and never deletes it', async () => {
    repo.getDraft.mockResolvedValue(createRecordOf({ recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' }));
    await mountCreate(blankCreate());
    expect(onRestoreCreate).toHaveBeenCalledTimes(1);
    expect(repo.deleteDraft).not.toHaveBeenCalled();

    await act(async () => {
      createControls.setCreateDraft(blankCreate(''));
    });
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await flush();

    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    expect(repo.saveDraft.mock.calls[0][0].payload).toEqual(blankCreate(''));
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  describe('a read that resolves after the maker has typed (late read, T-09-45)', () => {
    const stored = { recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' };
    let resolveRead;

    async function mountWithDeferredRead() {
      repo.getDraft.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRead = resolve;
          }),
      );
      await mountCreate(blankCreate());
      expect(repo.getDraft).toHaveBeenCalledTimes(1);
      expect(createRenders[createRenders.length - 1].draftRestoreDone).toBe(false);
    }

    async function resolveStored() {
      await act(async () => {
        resolveRead(createRecordOf(stored));
      });
      await flush();
    }

    it('keeps what was typed: no restore, no status, no delete, and the typed draft is written over the stored one', async () => {
      await mountWithDeferredRead();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Typed'));
      });
      await resolveStored();

      expect(onRestoreCreate).not.toHaveBeenCalled();
      expect(onPageStatus).not.toHaveBeenCalled();
      expect(repo.deleteDraft).not.toHaveBeenCalled();
      expect(createRenders[createRenders.length - 1].draftRestoreDone).toBe(true);

      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      await flush();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      const saved = repo.saveDraft.mock.calls[0][0];
      expect(saved.kind).toBe('create');
      expect(saved.payload.name).toBe('Typed');
    });

    it('restores the stored draft when the maker typed nothing while the read was out', async () => {
      await mountWithDeferredRead();
      await resolveStored();

      expect(onRestoreCreate).toHaveBeenCalledTimes(1);
      expect(onRestoreCreate).toHaveBeenCalledWith(stored);
      expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
    });

    it('typed, then cleared back to blank: nothing restored, the cleared payload written over the stored record, no delete', async () => {
      await mountWithDeferredRead();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Typed'));
      });
      await act(async () => {
        createControls.setCreateDraft(blankCreate(''));
      });
      await resolveStored();
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      await flush();

      expect(onRestoreCreate).not.toHaveBeenCalled();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      const saved = repo.saveDraft.mock.calls[0][0];
      expect(saved.payload).toEqual(blankCreate(''));
      expect(repo.deleteDraft).not.toHaveBeenCalled();

      // The next visit finds the cleared draft in the store and restores it.
      await unmountCurrent();
      repo.getDraft.mockReset();
      repo.getDraft.mockResolvedValue(structuredClone(saved));
      onRestoreCreate.mockClear();
      await mountCreate(blankCreate());
      expect(repo.getDraft).toHaveBeenCalledTimes(1);
      expect(onRestoreCreate).toHaveBeenCalledTimes(1);
      expect(onRestoreCreate).toHaveBeenCalledWith(blankCreate(''));
    });
  });

  describe('a final discard (Cancel on a creation)', () => {
    async function advance(ms = 250) {
      await act(async () => {
        vi.advanceTimersByTime(ms);
      });
      await flush();
    }

    function deferredDelete() {
      const handle = {};
      repo.deleteDraft.mockImplementation(
        () =>
          new Promise((resolve, reject) => {
            handle.resolve = resolve;
            handle.reject = reject;
          }),
      );
      return handle;
    }

    async function discardFinal() {
      let outcome = 'pending';
      let promise;
      await act(async () => {
        promise = createControls.discardDraft({ final: true });
        promise.then(
          () => {
            outcome = 'resolved';
          },
          () => {
            outcome = 'rejected';
          },
        );
      });
      await flush();
      return { promise, outcome: () => outcome };
    }

    it('is terminal: a restore read that resolves after it restores nothing, announces nothing and writes nothing', async () => {
      let resolveRead;
      repo.getDraft.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRead = resolve;
          }),
      );
      await mountCreate(blankCreate());
      await discardFinal();
      await act(async () => {
        resolveRead(createRecordOf({ recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' }));
      });
      await flush();
      await advance();
      expect(createRenders[createRenders.length - 1].draftRestoreDone).toBe(true);
      await unmountCurrent();
      await flush();

      expect(onRestoreCreate).not.toHaveBeenCalled();
      expect(onPageStatus).not.toHaveBeenCalled();
      expect(repo.saveDraft).not.toHaveBeenCalled();
      expect(repo.deleteDraft).toHaveBeenCalledTimes(1);
      expect(repo.deleteDraft).toHaveBeenCalledWith('v-new', 'create');
    });

    it('schedules no write for an edit made after it', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemon'));
      });
      await discardFinal();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemons'));
      });
      await advance();
      await unmountCurrent();
      await flush();

      expect(repo.saveDraft).not.toHaveBeenCalled();
    });

    it('is not what a plain discard does: the pens’ discard leaves an edit to be written', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      await act(async () => {
        createControls.discardDraft();
      });
      await flush();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemon'));
      });
      await advance();

      expect(repo.deleteDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemon');
    });

    it('resolves only once the delete resolves', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      const handle = deferredDelete();
      const discard = await discardFinal();
      expect(discard.outcome()).toBe('pending');

      await act(async () => {
        handle.resolve();
      });
      await flush();
      expect(discard.outcome()).toBe('resolved');
    });

    it('rejects when the delete fails, while a plain discard over a failing delete raises nothing', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      repo.deleteDraft.mockRejectedValue(new Error('store gone'));
      const discard = await discardFinal();
      expect(discard.outcome()).toBe('rejected');
      await expect(discard.promise).rejects.toThrow('store gone');

      await act(async () => {
        createControls.discardDraft();
      });
      await flush();
      expect(repo.deleteDraft).toHaveBeenCalledTimes(2);
    });

    it('gives back the ink that was waiting at Cancel at once when the delete fails', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemon'));
      });
      expect(repo.saveDraft).not.toHaveBeenCalled();
      repo.deleteDraft.mockRejectedValue(new Error('store gone'));
      await discardFinal();

      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemon');
    });

    it('writes an edit made after a failed final discard once the debounce has run', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemon'));
      });
      repo.deleteDraft.mockRejectedValue(new Error('store gone'));
      await discardFinal();
      repo.saveDraft.mockClear();

      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemons'));
      });
      expect(repo.saveDraft).not.toHaveBeenCalled();
      await advance();

      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemons');
    });

    it('holds an edit made while the delete is out, and writes it when the delete fails', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      const handle = deferredDelete();
      await discardFinal();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemons'));
      });
      await advance();
      await act(async () => {
        window.dispatchEvent(new Event('pagehide'));
      });
      await flush();
      expect(repo.saveDraft).not.toHaveBeenCalled();

      await act(async () => {
        handle.reject(new Error('store gone'));
      });
      await flush();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemons');
    });

    it('drops an edit made while the delete is out when the delete succeeds', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      const handle = deferredDelete();
      await discardFinal();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemons'));
      });
      await act(async () => {
        handle.resolve();
      });
      await flush();
      await advance();
      await unmountCurrent();
      await flush();

      expect(repo.saveDraft).not.toHaveBeenCalled();
    });
  });

  describe('endDraft and resumeDraft (Save, MAKE-10)', () => {
    async function advance(ms = 250) {
      await act(async () => {
        vi.advanceTimersByTime(ms);
      });
      await flush();
    }

    async function typeThenEnd(name) {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      await act(async () => {
        createControls.setCreateDraft(blankCreate(name));
      });
      await act(async () => {
        createControls.endDraft();
      });
      await flush();
    }

    it('stops the writer without deleting: the waiting write never happens', async () => {
      await typeThenEnd('Lemon');
      await advance(1000);
      expect(repo.saveDraft).not.toHaveBeenCalled();
      expect(repo.deleteDraft).not.toHaveBeenCalled();
    });

    it('schedules no write for a change made after it, and an unmount writes nothing', async () => {
      await typeThenEnd('Lemon');
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemons'));
      });
      await advance(1000);
      await unmountCurrent();
      await flush();
      expect(repo.saveDraft).not.toHaveBeenCalled();
      expect(repo.deleteDraft).not.toHaveBeenCalled();
    });

    it('resumeDraft writes the record held at endDraft at once', async () => {
      await typeThenEnd('Lemon');
      await act(async () => {
        createControls.resumeDraft();
      });
      await flush();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemon');
      expect(repo.deleteDraft).not.toHaveBeenCalled();
    });

    it('resumeDraft writes the newest record when the draft changed while it was ended', async () => {
      await typeThenEnd('Lemon');
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemons'));
      });
      await act(async () => {
        createControls.resumeDraft();
      });
      await flush();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemons');
    });

    it('after resumeDraft later edits are debounced as before', async () => {
      await typeThenEnd('Lemon');
      await act(async () => {
        createControls.resumeDraft();
      });
      repo.saveDraft.mockClear();
      await act(async () => {
        createControls.setCreateDraft(blankCreate('Lemony'));
      });
      expect(repo.saveDraft).not.toHaveBeenCalled();
      await advance();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      expect(repo.saveDraft.mock.calls[0][0].payload.name).toBe('Lemony');
    });

    it('resumeDraft with nothing waiting writes nothing more', async () => {
      repo.getDraft.mockResolvedValue(null);
      await mountCreate(blankCreate());
      await advance();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
      await act(async () => {
        createControls.endDraft();
      });
      await act(async () => {
        createControls.resumeDraft();
      });
      await flush();
      expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the method as its own issued-key ledger across a closed tab: the next step key is 4, not 3', async () => {
    const step = (n, extra = {}) => ({ n, leadIn: `lead ${n}`, instruction: `do ${n}`, ...extra });
    const method = [step(1), step(2), step(3, { removed: true })];
    repo.getDraft.mockResolvedValue(null);
    await mountCreate(blankCreate('Lemon'));

    await act(async () => {
      createControls.setCreateDraft({ ...blankCreate('Lemon'), method });
    });
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await flush();
    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    const written = repo.saveDraft.mock.calls[0][0];

    await unmountCurrent();
    repo.getDraft.mockReset();
    repo.getDraft.mockResolvedValue(structuredClone(written));
    onRestoreCreate.mockClear();
    await mountCreate(blankCreate());

    expect(onRestoreCreate).toHaveBeenCalledTimes(1);
    const restored = onRestoreCreate.mock.calls[0][0];
    expect(restored.method).toEqual(method);
    expect(nextStepKey(restored.method)).toBe(4);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });
});

// Phase 11 plan 10 (STRUCT-04, D-02, D-06, D-23): an edit of a saved first
// version is kept through the same hook, under the version's own key, as a
// draft of kind 'edit'. Nothing is written until the content differs from the
// saved version, a change made back deletes it, and a version's one draft key is
// guarded by family, so neither the recipe page, nor a pen, nor another tab's
// batch save can read, overwrite or delete the other family's record.
let editControls = null;
let editRenders = [];

const EDIT_CLEAN = {
  ...blankCreateDraft({ recipeId: 'r-saved', versionId: 'v-saved', name: 'Vanilla' }),
  description: 'Plain and cold.',
};

function EditHarness({ clean }) {
  const writer = useDraftWriter('v-saved', 'edit');
  const [createDraft, setCreateDraft] = useState(clean);
  const penOpenedAtRef = useRef(null);
  const { draftRestoreDone } = useKeptDraft({
    writer,
    versionId: 'v-saved',
    recipeId: 'r-saved',
    batchId: undefined,
    version: null,
    batches: [],
    batchesLoaded: false,
    loadFailed: false,
    mode: 'creating',
    amendingBatchId: null,
    penDraft: null,
    draft: null,
    amendBaseline: null,
    amendOpener: null,
    penOpenedAtRef,
    onRestorePlan: restorePlanSpy,
    onRestoreRecord,
    creating: true,
    creationKind: 'edit',
    cleanPayload: clean,
    createDraft,
    onRestoreCreate(payload) {
      onRestoreCreate(payload);
      setCreateDraft(payload);
    },
    onPageStatus,
    navigate,
  });
  editControls = { setCreateDraft, discardDraft: writer.discardDraft };
  editRenders.push({ createDraft, draftRestoreDone });
  return null;
}

async function mountEdit(clean = EDIT_CLEAN) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <StrictMode>
        <EditHarness clean={clean} />
      </StrictMode>,
    );
  });
  await flush();
}

function editRecordOf(payload) {
  return buildDraftRecord({ versionId: 'v-saved', kind: 'edit', payload, now: WRITTEN_AT });
}

describe('an edit of a saved version is kept as an edit draft (D-02, D-23)', () => {
  beforeEach(() => {
    editRenders = [];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  async function advance(ms = 250) {
    await act(async () => {
      vi.advanceTimersByTime(ms);
    });
    await flush();
  }

  it('writes nothing for an untouched edit, however long it is open', async () => {
    repo.getDraft.mockResolvedValue(undefined);
    await mountEdit();
    await advance(2000);
    expect(repo.saveDraft).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  it("writes a record of kind edit under the version's id once the content differs", async () => {
    repo.getDraft.mockResolvedValue(undefined);
    await mountEdit();
    await act(async () => {
      editControls.setCreateDraft({ ...EDIT_CLEAN, name: 'Vanilla bean' });
    });
    await advance();
    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
    const record = repo.saveDraft.mock.calls[0][0];
    expect(record.kind).toBe('edit');
    expect(record.versionId).toBe('v-saved');
    expect(record.payload.name).toBe('Vanilla bean');
  });

  it('a change made back to the saved content deletes the edit draft, naming its family', async () => {
    repo.getDraft.mockResolvedValue(undefined);
    await mountEdit();
    await act(async () => {
      editControls.setCreateDraft({ ...EDIT_CLEAN, name: 'Vanilla bean' });
    });
    await advance();
    await act(async () => {
      editControls.setCreateDraft(structuredClone(EDIT_CLEAN));
    });
    await advance();
    expect(repo.deleteDraft).toHaveBeenCalledTimes(1);
    expect(repo.deleteDraft).toHaveBeenCalledWith('v-saved', 'edit');
    expect(repo.saveDraft).toHaveBeenCalledTimes(1);
  });

  it('restores a kept edit draft once and announces it', async () => {
    const payload = { ...EDIT_CLEAN, name: 'Vanilla bean' };
    repo.getDraft.mockResolvedValue(editRecordOf(payload));
    await mountEdit();
    expect(onRestoreCreate).toHaveBeenCalledTimes(1);
    expect(onRestoreCreate).toHaveBeenCalledWith(payload);
    expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  it("leaves another tab's pen draft alone: nothing restored, nothing deleted, nothing written over it", async () => {
    const plan = buildDraftRecord({
      versionId: 'v-saved',
      kind: 'plan',
      payload: penDraftFromVersion(oliveOilVersion),
      penOpenedAt: OPENED_AT,
      now: WRITTEN_AT,
    });
    repo.getDraft.mockResolvedValue(plan);
    await mountEdit();
    expect(onRestoreCreate).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    expect(editRenders[editRenders.length - 1].draftRestoreDone).toBe(true);
    await advance(2000);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  it('deletes a stored edit draft that no longer fits, by its kind', async () => {
    repo.getDraft.mockResolvedValue(editRecordOf({ ...EDIT_CLEAN, machine: {} }));
    await mountEdit();
    expect(onRestoreCreate).not.toHaveBeenCalled();
    expect(repo.deleteDraft).toHaveBeenCalledWith('v-saved', 'edit');
  });
});

describe("a version's one draft key is guarded by family (T-11-28, T-11-55)", () => {
  beforeEach(() => {
    renders = [];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  it("the recipe page's restore over a kept edit draft deletes nothing and opens no pen", async () => {
    const edit = buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'edit',
      payload: blankCreateDraft({ recipeId: oliveOilVersion.recipeId, versionId: oliveOilVersion.id, name: 'Olive oil' }),
      now: WRITTEN_AT,
    });
    repo.getDraft.mockResolvedValue(edit);
    await mountStrict([]);
    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(onRestoreRecord).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    const last = renders[renders.length - 1];
    expect(last.draftRestoreDone).toBe(true);
    expect(last.mode).toBe('reading');
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    await flush();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    expect(repo.saveDraft).not.toHaveBeenCalled();
  });

  it("a pen's discard after a batch save in another tab leaves a kept edit draft in the store", async () => {
    // A store that keeps families, as repository.deleteDraft does.
    const stored = new Map([['v-saved', { kind: 'edit', versionId: 'v-saved' }]]);
    repo.deleteDraft.mockImplementation(async (versionId, family) => {
      const found = stored.get(versionId);
      if (family !== null && found && (family === 'pen' ? found.kind === 'edit' : found.kind !== family)) return false;
      stored.delete(versionId);
      return true;
    });
    repo.getDraft.mockResolvedValue(undefined);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(
        <Harness
          versionId="v-saved"
          recipeId="r-saved"
          version={{ ...oliveOilVersion, id: 'v-saved', recipeId: 'r-saved' }}
          batches={[]}
          batchId={undefined}
          batchesLoaded
          loadFailed={false}
        />,
      );
    });
    await flush();
    await act(async () => {
      controls.discardDraft();
    });
    await flush();
    expect(repo.deleteDraft).toHaveBeenCalledWith('v-saved', 'pen');
    expect(stored.get('v-saved')).toEqual({ kind: 'edit', versionId: 'v-saved' });
  });
});

// 12-10 (PHONE-01, CONTRACT section 2): below 724 the restore leaves a fitting
// plan record where it is, and exposes it as heldPlan with planGuard true.
describe('keepPlanShut (PHONE-01)', () => {
  const planRecord = () =>
    buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'plan',
      payload: { ...penDraftFromVersion(oliveOilVersion), versionLabel: 'held shut' },
      penOpenedAt: OPENED_AT,
      now: WRITTEN_AT,
    });
  const last = () => renders[renders.length - 1];

  it('does not restore, delete or announce a fitting plan record, and returns it as heldPlan with planGuard true', async () => {
    repo.getDraft.mockResolvedValue(structuredClone(planRecord()));
    await mountStrict([], { keepPlanShut: true });

    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    expect(repo.saveDraft).not.toHaveBeenCalled();
    expect(last().mode).toBe('reading');
    expect(last().draftRestoreDone).toBe(true);
    expect(last().heldPlan).toEqual(planRecord());
    expect(last().planGuard).toBe(true);
  });

  it('still deletes a plan record that no longer fits, and its planGuard is false', async () => {
    const stale = planRecord();
    delete stale.payload.rows['row-01'];
    repo.getDraft.mockResolvedValue(structuredClone(stale));
    await mountStrict([], { keepPlanShut: true });

    expect(repo.deleteDraft).toHaveBeenCalledWith(oliveOilVersion.id, 'plan');
    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(last().heldPlan).toBeNull();
    expect(last().planGuard).toBe(false);
  });

  it('still restores a record draft, and holds nothing', async () => {
    const payload = { ...draftFromBatch(augustSecondBatch), churnDate: '2026-10-11' };
    repo.getDraft.mockResolvedValue(structuredClone(buildDraftRecord({ versionId: oliveOilVersion.id, kind: 'record', payload, now: WRITTEN_AT })));
    await mountStrict([], { keepPlanShut: true });

    expect(onRestoreRecord).toHaveBeenCalledTimes(1);
    expect(last().heldPlan).toBeNull();
    expect(last().planGuard).toBe(false);
  });

  it('holds planGuard true until the first read settles, with nothing stored it then releases', async () => {
    let resolveRead;
    repo.getDraft.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRead = resolve;
        }),
    );
    await mountStrict([], { keepPlanShut: true });
    expect(last().draftRestoreDone).toBe(false);
    expect(last().planGuard).toBe(true);

    await act(async () => {
      resolveRead(undefined);
    });
    await flush();
    expect(last().draftRestoreDone).toBe(true);
    expect(last().planGuard).toBe(false);
  });

  it('a page that does not keep plans shut has planGuard false before and after the read', async () => {
    let resolveRead;
    repo.getDraft.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRead = resolve;
        }),
    );
    await mountStrict([]);
    expect(last().planGuard).toBe(false);
    await act(async () => {
      resolveRead(undefined);
    });
    await flush();
    expect(last().planGuard).toBe(false);
  });

  it('flipping keepPlanShut to false restores the held record once with the notice, through the one read path', async () => {
    repo.getDraft.mockResolvedValue(structuredClone(planRecord()));
    await mountStrict([], { keepPlanShut: true });
    expect(restorePlanSpy).not.toHaveBeenCalled();

    await setKeepPlanShut(false);

    expect(repo.getDraft).toHaveBeenCalledTimes(2);
    expect(restorePlanSpy).toHaveBeenCalledTimes(1);
    expect(restorePlanSpy).toHaveBeenCalledWith(planRecord().payload, OPENED_AT);
    expect(onPageStatus).toHaveBeenCalledTimes(1);
    expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
    expect(last().mode).toBe('developing');
    expect(last().heldPlan).toBeNull();
    expect(last().planGuard).toBe(false);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  });

  it('keeps planGuard true from the crossing until the re-read settles, and holds the record again if the window narrowed back', async () => {
    let calls = 0;
    let resolveSecond;
    repo.getDraft.mockImplementation(() => {
      calls += 1;
      if (calls === 1) return Promise.resolve(structuredClone(planRecord()));
      return new Promise((resolve) => {
        resolveSecond = resolve;
      });
    });
    await mountStrict([], { keepPlanShut: true });
    expect(last().planGuard).toBe(true);

    await setKeepPlanShut(false);
    expect(calls).toBe(2);
    expect(last().planGuard).toBe(true);
    expect(restorePlanSpy).not.toHaveBeenCalled();

    await setKeepPlanShut(true);
    expect(last().planGuard).toBe(true);
    await act(async () => {
      resolveSecond(structuredClone(planRecord()));
    });
    await flush();

    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(last().mode).toBe('reading');
    expect(last().heldPlan).toEqual(planRecord());
    expect(last().planGuard).toBe(true);
    expect(repo.deleteDraft).not.toHaveBeenCalled();
    expect(repo.saveDraft).not.toHaveBeenCalled();
  });

  it('flipping keepPlanShut with the pen already open changes nothing', async () => {
    repo.getDraft.mockResolvedValue(undefined);
    await mountStrict([], { keepPlanShut: false });
    await act(async () => {
      controls.openPlanPen({ ...penDraftFromVersion(oliveOilVersion), versionLabel: 'typed' }, OPENED_AT);
    });
    await setKeepPlanShut(true);
    await setKeepPlanShut(false);

    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    expect(last().mode).toBe('developing');
    expect(last().planGuard).toBe(false);
  });
});

describe('keepDraftShut and draftSettled (bug-sync-pen-opens-by-itself-other-window)', () => {
  const last = () => renders[renders.length - 1];
  const planRecord = () =>
    buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'plan',
      payload: { ...penDraftFromVersion(oliveOilVersion), versionLabel: 'typed in window 2' },
      penOpenedAt: OPENED_AT,
      now: WRITTEN_AT,
    });
  const amendRecord = () => {
    const amendBaseline = draftFromBatch(augustSecondBatch);
    return buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'amend',
      payload: { ...structuredClone(amendBaseline), note: 'typed in window 2' },
      amendingBatchId: augustSecondBatch.id,
      amendBaseline,
      now: WRITTEN_AT,
    });
  };
  const misfitRecord = () => {
    const stale = planRecord();
    delete stale.payload.rows['row-01'];
    return stale;
  };

  const recordRecord = () =>
    buildDraftRecord({
      versionId: oliveOilVersion.id,
      kind: 'record',
      payload: { ...draftFromBatch(augustSecondBatch), churnDate: '2026-10-11' },
      now: WRITTEN_AT,
    });

  // Everything a restore can do but read.
  const nothingDone = () => {
    expect(restorePlanSpy).not.toHaveBeenCalled();
    expect(onRestoreRecord).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(onPageStatus).not.toHaveBeenCalled();
    expect(repo.saveDraft).not.toHaveBeenCalled();
    expect(repo.deleteDraft).not.toHaveBeenCalled();
  };

  it.each([
    ['a plan draft', planRecord, [], false],
    ['a record draft', recordRecord, [], false],
    ['an amend draft of a batch on another address', amendRecord, [augustSecondBatch], false],
    ['a draft that no longer fits', misfitRecord, [], false],
    ['a record draft below 724', recordRecord, [], true],
    ['an amend draft below 724', amendRecord, [augustSecondBatch], true],
    ['a plan draft that no longer fits below 724', misfitRecord, [], true],
  ])('keepDraftShut with %s stored: it is read once, and nothing is opened, moved, said, written or deleted', async (_name, record, batches, keepPlanShut) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    repo.getDraft.mockResolvedValue(structuredClone(record()));
    await mountStrict(batches, { keepDraftShut: true, keepPlanShut });
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    await flush();

    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    nothingDone();
    expect(last()).toMatchObject({ mode: 'reading', draftRestoreDone: true, heldPlan: null, planGuard: false, draftSettled: true });
  });

  it('keepDraftShut below 724 still holds a fitting plan shut, and it is settled; once the window widens it is not, until the pen it opens has closed', async () => {
    let resolveSecond;
    repo.getDraft.mockResolvedValueOnce(structuredClone(planRecord()));
    await mountStrict([], { keepDraftShut: true, keepPlanShut: true });
    nothingDone();
    expect(last()).toMatchObject({ mode: 'reading', heldPlan: planRecord(), planGuard: true, draftSettled: true });

    repo.getDraft.mockImplementation(() => new Promise((resolve) => { resolveSecond = resolve; }));
    const from = renders.length;
    await setKeepPlanShut(false);
    // Every render from the crossing on, the one before the widening effect included.
    expect(renders.slice(from).map((render) => render.draftSettled)).not.toContain(true);
    await act(async () => {
      resolveSecond(structuredClone(planRecord()));
    });
    await flush();
    expect(restorePlanSpy).toHaveBeenCalledTimes(1);
    expect(onPageStatus).toHaveBeenCalledWith(DRAFT_KEPT_STATUS);
    expect(last()).toMatchObject({ mode: 'developing', planGuard: false, draftSettled: false });

    await act(async () => {
      controls.discardDraft();
      controls.setMode('reading');
    });
    await flush();
    expect(last()).toMatchObject({ mode: 'reading', draftSettled: true });
  });

  it('keepDraftShut below 724, the window widened before the first read has resolved: the plan is not opened', async () => {
    let resolveRead;
    repo.getDraft.mockImplementation(() => new Promise((resolve) => { resolveRead = resolve; }));
    await mountStrict([], { keepDraftShut: true, keepPlanShut: true });
    await setKeepPlanShut(false);
    await act(async () => {
      resolveRead(structuredClone(planRecord()));
    });
    await flush();
    expect(repo.getDraft).toHaveBeenCalledTimes(1);
    nothingDone();
    expect(last()).toMatchObject({ mode: 'reading', draftRestoreDone: true, heldPlan: null, planGuard: false, draftSettled: true });
  });

  it('keepDraftShut is settled before the page has read its version and batches', async () => {
    await mountStrict([], { keepDraftShut: true, batchesLoaded: false });
    expect(repo.getDraft).not.toHaveBeenCalled();
    expect(last()).toMatchObject({ draftRestoreDone: false, draftSettled: true });
  });

  it('without keepDraftShut the draft is settled once the read has ended with no pen open', async () => {
    let resolveRead;
    repo.getDraft.mockImplementation(() => new Promise((resolve) => { resolveRead = resolve; }));
    await mountStrict([]);
    expect(last().draftSettled).toBe(false);
    await act(async () => {
      resolveRead(undefined);
    });
    await flush();
    expect(last().draftSettled).toBe(true);
  });

  it('a restored pen is not settled while it is open, and is once it has closed', async () => {
    repo.getDraft.mockResolvedValue(structuredClone(planRecord()));
    await mountStrict([]);
    expect(last()).toMatchObject({ mode: 'developing', draftRestoreDone: true, draftSettled: false });
    await act(async () => {
      controls.discardDraft();
      controls.setMode('reading');
    });
    await flush();
    expect(last()).toMatchObject({ mode: 'reading', draftSettled: true });
  });
});
