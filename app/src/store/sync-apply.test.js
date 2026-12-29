// The device side of sync, in fake-indexeddb (plan 17-06): what waits to be sent, what an answer changes, how a
// pulled page lands without touching an open pen or a kept draft, and what is held, set aside and retried. A joined
// device is made with applyFirstCopy from real seed records, so every body passes the import's own validators.
import { fittingDraft, fittingEdit } from '../../tests/kept-drafts.js';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { createRepository } from './repository.js';
import { DB_NAME } from './db.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { decideChange } from '../domain/merge.js';
import { codeFromVersionId } from '../domain/sheetCode.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

const group = (recipeId) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === recipeId));
// coconut: one recipe, v1 with a child v2, a batch on each. pineapple: v1 and its batch.
const coconut = group('coconut');
const pineapple = group('pineapple');
const COPY = {
  recipes: [coconut.recipe, pineapple.recipe],
  versions: [...coconut.versions, ...pineapple.versions],
  batches: [...coconut.batches, ...pineapple.batches],
};
const [R1, R2] = COPY.recipes;
const [V1, V2, V3] = COPY.versions;
const [B1, B2, B3] = COPY.batches;

const baseRow = (tbl, record, seq, rev = 1) => ({ key: `${tbl}:${record.id}`, tbl, id: record.id, rev, seq, base: structuredClone(record) });
let nextSeq = 1;
function copyOf(records = COPY) {
  nextSeq = 1;
  return {
    recipes: structuredClone(records.recipes),
    versions: structuredClone(records.versions),
    batches: structuredClone(records.batches),
    bases: [
      ...records.recipes.map((record) => baseRow('recipes', record, nextSeq++)),
      ...records.versions.map((record) => baseRow('versions', record, nextSeq++)),
      ...records.batches.map((record) => baseRow('batches', record, nextSeq++)),
    ],
    state: { key: 'device', dataVersion: 1, cursor: 30, copiedAt: '2026-12-16T09:00:00.000Z' },
  };
}

async function joinedDevice() {
  const repository = createRepository();
  await repository.applyFirstCopy(copyOf());
  return repository;
}

function rawRead(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction(name).objectStore(name).getAll();
      read.onsuccess = () => {
        db.close();
        resolve(read.result);
      };
      read.onerror = () => reject(read.error);
    };
    request.onerror = () => reject(request.error);
  });
}
const metaRow = async (tbl, id) => (await rawRead('syncMeta')).find((row) => row.key === `${tbl}:${id}`);
const noteRows = () => rawRead('syncNotes');

const childOf = (parent, id) => ({
  ...structuredClone(parent),
  id,
  parentVersionId: parent.id,
  parentVersionLabel: parent.versionLabel,
  versionLabel: id,
  sheetCode: codeFromVersionId(id),
});
const titled = (version, sheetTitle) => ({ ...structuredClone(version), sheetTitle });
const tasted = (batch, note) => ({ ...structuredClone(batch), tasting: { ...structuredClone(batch.tasting), note } });
const churned = (batch, nextTimeNote) => ({ ...structuredClone(batch), churn: { ...structuredClone(batch.churn), nextTimeNote } });
const renamed = (recipe, name) => ({ ...structuredClone(recipe), name });

// One item of a pulled page, body as the store holds it: JSON text.
const record = (tbl, body, rev, seq) => ({ kind: 'record', tbl, id: body.id, rev, seq, body: JSON.stringify(body) });
const page = (items, cursor) => ({ items, cursor: cursor ?? (items.length > 0 ? Math.max(...items.map((item) => item.seq)) : 30), next: false });
const change = (tbl, body, opKey = `op-${tbl}-${body.id}`) => ({ tbl, id: body.id, opKey, body: JSON.stringify(body) });
const result = (opKey, outcome, rev, seq, body, extra = {}) => ({ opKey, outcome, rev, seq, ...(body ? { body: JSON.stringify(body) } : {}), ...extra });

// ------------------------------------------------------------------------------------------------------------
// Task 1: one saved edit goes out and one pulled record comes in, through the seam
// ------------------------------------------------------------------------------------------------------------
describe('the tracer: a saved edit goes out, a pulled record comes in', () => {
  it('a saved edit to a version is the one waiting change, with its base rev', async () => {
    const repository = await joinedDevice();
    expect(await repository.waitingChanges()).toEqual([]);
    const edited = titled(V1, 'More coconut');
    await repository.saveVersion(edited);
    const waiting = await repository.waitingChanges();
    expect(waiting).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 1, body: edited }]);
    expect(await repository.waitingCount()).toBe(1);
  });

  it('applySent of an applied answer with rev 2 and seq 40 leaves nothing waiting', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'More coconut');
    await repository.saveVersion(edited);
    const sent = [change('versions', edited)];
    const out = await repository.applySent(sent, [result('op-versions-' + V1.id, 'applied', 2, 40)], { openPens: new Set() });
    expect(out).toEqual({ applied: [], held: [] });
    expect(await repository.waitingChanges()).toEqual([]);
    expect(await metaRow('versions', V1.id)).toMatchObject({ rev: 2, seq: 40, base: edited });
  });

  it('applyPulled of a newer body of a recipe the device has not changed writes it and its base, and sets the cursor', async () => {
    const repository = await joinedDevice();
    const newer = renamed(R1, 'Coconut, reworked');
    const out = await repository.applyPulled(page([record('recipes', newer, 2, 41)]));
    expect(out.applied).toEqual([{ tbl: 'recipes', id: R1.id, recipeId: R1.id }]);
    expect(await repository.getRecipe(R1.id)).toEqual(newer);
    expect(await metaRow('recipes', R1.id)).toMatchObject({ rev: 2, seq: 41, base: newer });
    expect((await repository.deviceSyncState()).cursor).toBe(41);
    expect(await repository.waitingChanges()).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Task 2: every answer and every pulled action
// ------------------------------------------------------------------------------------------------------------
describe('waitingChanges', () => {
  it('lists a recipe, version and batch that differ from their base or have none, with baseRev 0 and no base for a new record', async () => {
    const repository = await joinedDevice();
    const madeRecipe = { id: 'r-new', name: 'New', description: '' };
    await repository.saveRecipe(madeRecipe);
    const waiting = await repository.waitingChanges();
    expect(waiting).toEqual([{ tbl: 'recipes', id: 'r-new', baseRev: 0, body: madeRecipe }]);
  });

  it('gives a batch its base and madeFrom: the stored body of its version', async () => {
    const repository = await joinedDevice();
    const edited = tasted(B1, 'Better than last time');
    await repository.saveBatch(edited);
    const [one] = await repository.waitingChanges();
    expect(one.tbl).toBe('batches');
    expect(one.baseRev).toBe(1);
    expect(one.base).toEqual(B1);
    expect(one.body).toEqual(edited);
    expect(one.madeFrom).toEqual({ versionId: V1.id, body: V1 });
  });

  it('gives a next version the store does not hold its madeFrom, the stored body of its parent, and an edit to a stored one none', async () => {
    const repository = await joinedDevice();
    const child = childOf(V3, 'v-child');
    await repository.createVersion(child);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: 'v-child', baseRev: 0, body: child, madeFrom: { versionId: V3.id, body: V3 } }]);
    await repository.applySent([change('versions', child, 'op-c')], [result('op-c', 'applied', 1, 60)]);
    const edited = titled(child, 'Edited');
    await repository.saveVersion(edited);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: 'v-child', baseRev: 1, body: edited }]);
  });

  it('a next version in a recipe that was never sent carries its madeFrom too, and a first version has none', async () => {
    const repository = await joinedDevice();
    const root = { ...structuredClone(V3), id: 'v-root', recipeId: 'r-new', parentVersionId: null, parentVersionLabel: null, sheetCode: codeFromVersionId('v-root') };
    await repository.createRecipeWithVersion({ recipe: { id: 'r-new', name: 'New', description: '' }, version: root });
    await repository.createVersion(childOf(root, 'v-next'));
    const waiting = new Map((await repository.waitingChanges()).map((one) => [one.id, one]));
    expect(waiting.get('v-next').madeFrom).toEqual({ versionId: 'v-root', body: root });
    expect(Object.hasOwn(waiting.get('v-root'), 'madeFrom')).toBe(false);
  });

  it('never lists a draft, and a kept draft is never sent (T-17-20)', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft({ shapeVersion: 1, versionId: V1.id, kind: 'plan', payload: { note: 'half a plan' }, updatedAt: '2026-12-16T09:00:00.000Z' });
    expect(await repository.waitingChanges()).toEqual([]);
    expect(JSON.stringify(await repository.waitingChanges())).not.toContain('half a plan');
  });

  it('a record refused for sheetcode is left out while its body equals the note body, and is back after an edit; one refused for version stays (K37)', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Refused words');
    const other = titled(V3, 'Dependent words');
    await repository.saveVersion(edited);
    await repository.saveVersion(other);
    await repository.applySent(
      [change('versions', edited, 'a'), change('versions', other, 'b')],
      [result('a', 'refused', 0, 0, null, { reason: 'sheetcode' }), result('b', 'refused', 0, 0, null, { reason: 'version' })],
    );
    expect((await repository.waitingChanges()).map((one) => one.id)).toEqual([V3.id]);
    expect(await repository.waitingCount()).toBe(1);
    await repository.saveVersion(titled(V1, 'Refused words, changed'));
    expect((await repository.waitingChanges()).map((one) => one.id).sort()).toEqual([V1.id, V3.id].sort());
  });
});

describe('applySent', () => {
  async function sendOne(repository, tbl, body, answerFor, options = {}) {
    const sent = [change(tbl, body, 'op')];
    return repository.applySent(sent, [answerFor], { openPens: new Set(), ...options });
  }

  it('same and clash set the base to the sent body', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Same words');
    await repository.saveVersion(edited);
    await sendOne(repository, 'versions', edited, result('op', 'same', 2, 50));
    expect(await metaRow('versions', V1.id)).toMatchObject({ rev: 2, seq: 50, base: edited });
    expect(await repository.waitingChanges()).toEqual([]);
  });

  it('merged sets base and local to the answer body', async () => {
    const repository = await joinedDevice();
    const mine = churned(B1, 'my churn note');
    const theirs = tasted(B1, 'their tasting');
    const merged = { ...mine, tasting: theirs.tasting };
    await repository.saveBatch(mine);
    const out = await sendOne(repository, 'batches', mine, result('op', 'merged', 2, 51, merged));
    expect(out.applied).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
    expect(await repository.getBatch(B1.id)).toEqual(merged);
    expect(await metaRow('batches', B1.id)).toMatchObject({ rev: 2, seq: 51, base: merged });
    expect(await repository.waitingChanges()).toEqual([]);
  });

  it('a clash in which the store kept its own other part takes the answer body and nothing waits (K07)', async () => {
    const repository = await joinedDevice();
    const mine = churned(B1, 'my churn note');
    const answerBody = { ...churned(B1, 'their churn note'), tasting: tasted(B1, 'their tasting').tasting };
    await repository.saveBatch(mine);
    await sendOne(repository, 'batches', mine, result('op', 'clash', 2, 52, answerBody, { keptIds: ['k1'] }));
    expect(await repository.getBatch(B1.id)).toEqual(answerBody);
    expect(await repository.waitingChanges()).toEqual([]);
  });

  it('merged while the record changed again since the send: base is the sent body at the answer rev, the record is the second save, and the next send carries that base (K36)', async () => {
    const repository = await joinedDevice();
    const first = churned(B1, 'first churn note');
    const second = { ...first, tasting: tasted(B1, 'second tasting').tasting };
    const answerBody = { ...first, tasting: tasted(B1, 'their tasting').tasting };
    await repository.saveBatch(first);
    const sent = [change('batches', first, 'op')];
    await repository.saveBatch(second);
    await repository.applySent(sent, [result('op', 'merged', 2, 53, answerBody)], { openPens: new Set() });
    expect(await repository.getBatch(B1.id)).toEqual(second);
    const [next] = await repository.waitingChanges();
    expect(next.baseRev).toBe(2);
    expect(next.base).toEqual(first);
    expect(next.body).toEqual(second);
  });

  it('late sets base and local to the store body, also for a version a waiting batch names, with nothing held; the batch goes out with madeFrom the store body', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'A late edit');
    const storeBody = titled(V1, 'The store version');
    await repository.saveVersion(edited);
    await repository.saveBatch(tasted(B1, 'A waiting batch'));
    const out = await sendOne(repository, 'versions', edited, result('op', 'late', 1, 54, storeBody, { keptIds: ['k-late'] }));
    expect(out.held).toEqual([]);
    expect(out.applied).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
    expect(await repository.getVersion(V1.id)).toEqual(storeBody);
    const waiting = await repository.waitingChanges();
    expect(waiting).toHaveLength(1);
    expect(waiting[0].madeFrom).toEqual({ versionId: V1.id, body: storeBody });
  });

  it('refused writes an unsent note and the record stays waiting; an applied answer after it removes the note (K31)', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Refused once');
    await repository.saveVersion(edited);
    await sendOne(repository, 'versions', edited, result('op', 'refused', 0, 0, null, { reason: 'version' }));
    const [note] = await noteRows();
    expect(note).toMatchObject({ key: `unsent:versions:${V1.id}`, kind: 'unsent', reason: 'version', body: edited, cleared: false });
    expect(typeof note.createdAt).toBe('number');
    expect(await repository.getVersion(V1.id)).toEqual(edited);
    expect(await repository.waitingChanges()).toHaveLength(1);
    await sendOne(repository, 'versions', edited, result('op', 'applied', 2, 55));
    expect(await noteRows()).toEqual([]);
  });

  it('drops a held incoming whose seq is at or below the answer seq and keeps one above it (D-10)', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Waiting edit');
    await repository.saveVersion(edited);
    // Another device's body arrives while this one waits: held, with rev 2 and seq 44.
    await repository.applyPulled(page([record('versions', titled(V1, 'Their words'), 2, 44)]));
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 2, seq: 44 });
    await sendOne(repository, 'versions', edited, result('op', 'applied', 3, 45));
    expect((await metaRow('versions', V1.id)).incoming).toBeUndefined();

    const again = titled(V1, 'Waiting edit two');
    await repository.saveVersion(again);
    await repository.applyPulled(page([record('versions', titled(V1, 'Their words two'), 5, 60)]));
    await sendOne(repository, 'versions', again, result('op', 'applied', 4, 50));
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 5, seq: 60 });
  });

  it('a merged answer for a batch with an open amend pen on that batch holds the answer, never writes the record, and resolves held; applyHeld after the pen closes applies it (K28)', async () => {
    const repository = await joinedDevice();
    const mine = churned(B1, 'my churn note');
    const merged = { ...mine, tasting: tasted(B1, 'their tasting').tasting };
    await repository.saveBatch(mine);
    const out = await sendOne(repository, 'batches', mine, result('op', 'merged', 2, 56, merged), { openPens: new Set([`batches:${B1.id}`]) });
    expect(out.held).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
    expect(out.applied).toEqual([]);
    expect(await repository.getBatch(B1.id)).toEqual(mine);
    const row = await metaRow('batches', B1.id);
    expect(row.incoming).toEqual({ rev: 2, seq: 56, body: merged, answer: true });
    expect(row.base).toEqual(mine);
    expect(row.rev).toBe(1);

    expect(await repository.applyHeld({ openPens: new Set([`batches:${B1.id}`]) })).toEqual({ applied: [] });
    const landed = await repository.applyHeld({ openPens: new Set() });
    expect(landed.applied).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
    expect(await repository.getBatch(B1.id)).toEqual(merged);
    expect(await metaRow('batches', B1.id)).toMatchObject({ rev: 2, seq: 56, base: merged });
    expect((await metaRow('batches', B1.id)).incoming).toBeUndefined();
  });

  describe('a late answer for a version with an open pen, at the base rev (the round 4 recheck HIGH)', () => {
    async function heldLate() {
      const repository = await joinedDevice();
      const edited = titled(V1, 'My late edit');
      const storeBody = titled(V1, 'The store version');
      await repository.saveVersion(edited);
      const out = await sendOne(repository, 'versions', edited, result('op', 'late', 1, 57, storeBody), { openPens: new Set([`versions:${V1.id}`]) });
      return { repository, edited, storeBody, out };
    }

    it('holds the answer marked as an answer and lists the version in held', async () => {
      const { repository, edited, storeBody, out } = await heldLate();
      expect(out.held).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
      expect(await repository.getVersion(V1.id)).toEqual(edited);
      const row = await metaRow('versions', V1.id);
      expect(row.incoming).toEqual({ rev: 1, seq: 57, body: storeBody, answer: true });
      expect(row.base).toEqual(edited);
      expect(row.rev).toBe(1);
    });

    it('applyHeld with the pen still open leaves it held', async () => {
      const { repository } = await heldLate();
      await repository.applyHeld({ openPens: new Set([`versions:${V1.id}`]) });
      expect((await metaRow('versions', V1.id)).incoming).toBeDefined();
    });

    it('applyHeld after the pen closes with no save writes the store body as the version and its base, and nothing waits', async () => {
      const { repository, storeBody } = await heldLate();
      await repository.applyHeld({ openPens: new Set() });
      expect(await repository.getVersion(V1.id)).toEqual(storeBody);
      const row = await metaRow('versions', V1.id);
      expect(row).toMatchObject({ rev: 1, seq: 57, base: storeBody });
      expect(row.incoming).toBeUndefined();
      expect(await repository.waitingChanges()).toEqual([]);
    });

    it('after a save from the pen, applyHeld leaves it held; the save is answered late and applySent writes the store body and drops the held answer', async () => {
      const { repository, storeBody } = await heldLate();
      const saved = titled(V1, 'Saved from the pen');
      await repository.saveVersion(saved);
      await repository.applyHeld({ openPens: new Set() });
      expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ answer: true });
      expect(await repository.getVersion(V1.id)).toEqual(saved);
      await repository.applySent([change('versions', saved, 'op2')], [result('op2', 'late', 1, 58, storeBody)], { openPens: new Set() });
      expect(await repository.getVersion(V1.id)).toEqual(storeBody);
      expect((await metaRow('versions', V1.id)).incoming).toBeUndefined();
      expect(await repository.waitingChanges()).toEqual([]);
    });
  });

  // The store's own rule (decideChange) decides each answer here, at the rev and seq the record's base already holds.
  // The late tests above answer with another body and a seq of their own, so they pass with or without the rule that
  // a late answer at the base rev, while the record is still the sent body, is not met twice (plan 17-08, ee14762e);
  // each test here fails with ee14762e's three lines reverted.
  describe('store-shaped answers at the base rev while the record is still the sent body (plan 17-08, ee14762e)', () => {
    // Marks the waiting change as sent, then lets the store's rule answer it at the rev and seq the row already holds.
    async function answerFromStore(repository, tbl, links, openPens) {
      const [waiting] = await repository.waitingChanges();
      const row = await metaRow(tbl, waiting.id);
      const decision = decideChange({
        change: { ...waiting, size: JSON.stringify(waiting.body).length },
        current: { rev: row.rev, seq: row.seq, body: row.base },
        links,
      });
      const sent = [change(tbl, waiting.body, 'op')];
      await repository.markSent(sent);
      const answer = [result('op', decision.outcome, row.rev, row.seq, decision.body, decision.outcome === 'late' ? { keptIds: ['k-late'] } : {})];
      return { row, decision, applied: await repository.applySent(sent, answer, { openPens }) };
    }

    it('a late answer with no pen takes the store body as the version and its base, and the version is not sent again', async () => {
      const repository = await joinedDevice();
      await repository.saveVersion(titled(V1, 'A new sheet title'));
      const { row, decision, applied } = await answerFromStore(repository, 'versions', { locked: 'batch' }, new Set());
      expect(decision.outcome).toBe('late');
      expect(decision.body).toEqual(V1);
      expect(applied).toEqual({ applied: [{ tbl: 'versions', id: V1.id, recipeId: R1.id }], held: [] });
      expect(await repository.getVersion(V1.id)).toEqual(V1);
      const after = await metaRow('versions', V1.id);
      expect(after).toMatchObject({ rev: row.rev, seq: row.seq, base: V1 });
      expect(after.sent).toBeUndefined();
      expect(after.incoming).toBeUndefined();
      expect(await repository.waitingChanges()).toEqual([]);
    });

    it('a late answer with a pen open on the version is held, and applyHeld with no pen lands the store body', async () => {
      const repository = await joinedDevice();
      const edited = titled(V1, 'A new sheet title');
      await repository.saveVersion(edited);
      const { row, decision, applied } = await answerFromStore(repository, 'versions', { locked: 'batch' }, new Set([`versions:${V1.id}`]));
      expect(decision.outcome).toBe('late');
      expect(decision.body).toEqual(V1);
      expect(applied).toEqual({ applied: [], held: [{ tbl: 'versions', id: V1.id, recipeId: R1.id }] });
      expect(await repository.getVersion(V1.id)).toEqual(edited);
      const held = await metaRow('versions', V1.id);
      expect(held.base).toEqual(edited);
      expect(held.rev).toBe(row.rev);
      expect(held.incoming).toEqual({ rev: row.rev, seq: row.seq, body: V1, answer: true });
      expect(held.sent).toBeUndefined();
      expect(await repository.waitingChanges()).toEqual([]);

      const landed = await repository.applyHeld({ openPens: new Set() });
      expect(landed.applied).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
      expect(await repository.getVersion(V1.id)).toEqual(V1);
      const after = await metaRow('versions', V1.id);
      expect(after).toMatchObject({ rev: row.rev, seq: row.seq, base: V1 });
      expect(after.incoming).toBeUndefined();
      expect(await repository.waitingChanges()).toEqual([]);
    });

    // The store answers with its stored batch, not a body equal to the sent one: only changed differs, because
    // mergeBatch keeps the stored changed when no part is taken.
    it('an amend save that changes no part is answered same with the stored batch, and the batch is not sent again', async () => {
      const repository = await joinedDevice();
      const amended = { ...structuredClone(B1), changed: '2026-12-16T10:00:00.000Z' };
      await repository.saveBatch(amended);
      const { row, decision, applied } = await answerFromStore(repository, 'batches', { version: { rev: 1, body: V1 }, versionLocked: false }, new Set());
      expect(decision.outcome).toBe('same');
      expect(decision.body).toEqual(B1);
      const after = await metaRow('batches', B1.id);
      expect(after.sent).toBeUndefined();
      expect(after).toMatchObject({ rev: row.rev, seq: row.seq, base: B1 });
      expect(applied.applied).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
      expect(await repository.getBatch(B1.id)).toEqual(B1);
      expect(await repository.waitingChanges()).toEqual([]);
    });
  });

  it('a bodiless applied answer under a guard moves the base rev, holds nothing and leaves held empty, so the same run second pull of the own record is skipped', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Edited under a pen');
    await repository.saveVersion(edited);
    const out = await sendOne(repository, 'versions', edited, result('op', 'applied', 2, 59), { openPens: new Set([`versions:${V1.id}`]) });
    expect(out).toEqual({ applied: [], held: [] });
    const row = await metaRow('versions', V1.id);
    expect(row).toMatchObject({ rev: 2, seq: 59, base: edited });
    expect(row.incoming).toBeUndefined();
    const pulled = await repository.applyPulled(page([record('versions', edited, 2, 59)]), { openPens: new Set([`versions:${V1.id}`]) });
    expect(pulled).toEqual({ applied: [], held: [], kept: [], setAside: [] });
  });

  it('applySent of the same answer twice leaves every store as after the first (SYNC-03)', async () => {
    const repository = await joinedDevice();
    const mine = churned(B1, 'my churn note');
    const merged = { ...mine, tasting: tasted(B1, 'their tasting').tasting };
    await repository.saveBatch(mine);
    const sent = [change('batches', mine, 'op')];
    const answer = [result('op', 'merged', 2, 61, merged)];
    await repository.applySent(sent, answer, { openPens: new Set() });
    const first = { batches: await repository.getAllBatches(), meta: await rawRead('syncMeta'), notes: await noteRows() };
    await repository.applySent(sent, answer, { openPens: new Set() });
    expect({ batches: await repository.getAllBatches(), meta: await rawRead('syncMeta'), notes: await noteRows() }).toEqual(first);
  });

  it('every write calls changed(), so the bar counts move', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Count me');
    await repository.saveVersion(edited);
    const listener = vi.fn();
    repository.subscribeStoreChange(listener);
    await repository.applySent([change('versions', edited, 'op')], [result('op', 'applied', 2, 62)], { openPens: new Set() });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('a send that was answered failed (bug-one-failing-send-holds-back-the-rest)', () => {
  const FAILED = { reason: 'failed' };
  const answerFailed = (repository, tbl, body) =>
    repository.applySent([change(tbl, body, 'op')], [result('op', 'refused', 0, 0, null, FAILED)], { openPens: new Set() });

  it('writes the note, keeps the sent mark and leaves the record waiting, listed as failed', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Not taken');
    await repository.saveVersion(edited);
    await repository.markSent([change('versions', edited, 'op')]);
    await answerFailed(repository, 'versions', edited);
    expect(await noteRows()).toEqual([expect.objectContaining({ key: `unsent:versions:${V1.id}`, kind: 'unsent', reason: 'failed', body: edited })]);
    expect((await metaRow('versions', V1.id)).sent).toEqual({ opKey: 'op', body: edited });
    expect(await repository.waitingCount()).toBe(1);
    expect(await repository.waitingChanges()).toEqual([expect.objectContaining({ id: V1.id, failed: true })]);
  });

  it('keeps the mark also when the record has gone back to its base, since the store may hold the sent body', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Not taken');
    await repository.saveVersion(edited);
    await repository.markSent([change('versions', edited, 'op')]);
    await repository.saveVersion(structuredClone(V1));
    await answerFailed(repository, 'versions', edited);
    expect((await metaRow('versions', V1.id)).sent).toEqual({ opKey: 'op', body: edited });
    expect(await noteRows()).toHaveLength(1);
  });

  it('a mark flagged failed no longer decides the body: the present one is listed, at the same rev and base', async () => {
    const repository = await joinedDevice();
    const first = churned(B1, 'first churn note');
    const second = churned(B1, 'second churn note');
    await repository.saveBatch(first);
    await repository.markSent([change('batches', first, 'op-1')], { failed: true });
    expect((await metaRow('batches', B1.id)).sent).toEqual({ opKey: 'op-1', body: first, failed: true });
    await repository.saveBatch(second);
    let [waiting] = await repository.waitingChanges();
    expect(waiting).toMatchObject({ body: second, baseRev: 1, base: B1 });

    await repository.markSent([change('batches', first, 'op-2')]);
    expect((await metaRow('batches', B1.id)).sent).toEqual({ opKey: 'op-2', body: first });
    [waiting] = await repository.waitingChanges();
    expect(waiting.body).toEqual(first);
  });

  it('a pull that brings the flagged body takes it as the base, and the edit since still waits', async () => {
    const repository = await joinedDevice();
    const first = titled(V1, 'First save');
    const second = titled(V1, 'Second save');
    await repository.saveVersion(first);
    await repository.markSent([change('versions', first, 'op')], { failed: true });
    await repository.saveVersion(second);
    await repository.applyPulled(page([record('versions', first, 2, 64)]));
    expect(await repository.getVersion(V1.id)).toEqual(second);
    expect(await metaRow('versions', V1.id)).toMatchObject({ rev: 2, base: first });
    expect((await metaRow('versions', V1.id)).sent).toBeUndefined();
    expect(await repository.waitingChanges()).toEqual([expect.objectContaining({ baseRev: 2, body: second })]);
  });

  it('a repeat of the same failure keeps cleared and createdAt; an applied answer then removes the note and the mark', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Not taken');
    await repository.saveVersion(edited);
    await repository.markSent([change('versions', edited, 'op')]);
    await answerFailed(repository, 'versions', edited);
    await repository.clearEntry((await repository.lookAtEntries())[0]);
    const [cleared] = await noteRows();
    await answerFailed(repository, 'versions', edited);
    expect(await noteRows()).toEqual([{ ...cleared, cleared: true }]);

    await repository.applySent([change('versions', edited, 'op')], [result('op', 'applied', 2, 66)], { openPens: new Set() });
    expect(await noteRows()).toEqual([]);
    expect((await metaRow('versions', V1.id)).sent).toBeUndefined();
  });
});

describe('markSent (K34, K35)', () => {
  it('writes the opKey and body to the syncMeta sent field, and applySent clears it', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Sent words');
    await repository.saveVersion(edited);
    await repository.markSent([change('versions', edited, 'op')]);
    expect((await metaRow('versions', V1.id)).sent).toEqual({ opKey: 'op', body: edited });
    await repository.applySent([change('versions', edited, 'op')], [result('op', 'applied', 2, 63)], { openPens: new Set() });
    expect((await metaRow('versions', V1.id)).sent).toBeUndefined();
  });

  it('a lost reply, then another save, then the sent body arriving: adopt, the second save still waiting with the new base rev (K34)', async () => {
    const repository = await joinedDevice();
    const first = titled(V1, 'First save');
    const second = titled(V1, 'Second save');
    await repository.saveVersion(first);
    await repository.markSent([change('versions', first, 'op')]);
    await repository.saveVersion(second);
    const out = await repository.applyPulled(page([record('versions', first, 2, 64)]));
    expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
    expect(await repository.getVersion(V1.id)).toEqual(second);
    const [waiting] = await repository.waitingChanges();
    expect(waiting).toMatchObject({ id: V1.id, baseRev: 2, body: second });
    expect((await metaRow('versions', V1.id)).sent).toBeUndefined();
  });

  it('a lost reply, then a revert, then the sent body arriving: adopt, the revert waiting (K35)', async () => {
    const repository = await joinedDevice();
    const first = titled(V1, 'First save');
    await repository.saveVersion(first);
    await repository.markSent([change('versions', first, 'op')]);
    await repository.saveVersion(structuredClone(V1));
    await repository.applyPulled(page([record('versions', first, 2, 65)]));
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    const [waiting] = await repository.waitingChanges();
    expect(waiting).toMatchObject({ id: V1.id, baseRev: 2, body: V1 });
  });
});

describe('applyPulled', () => {
  it('a held version incoming at rev 3, then a pull at rev 4 equal to the local body: adopt, the rev-3 incoming dropped (K29, R3)', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Waiting edit');
    await repository.saveVersion(edited);
    await repository.applyPulled(page([record('versions', titled(V1, 'Their rev 3'), 3, 70)]));
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 3 });
    await repository.applyPulled(page([record('versions', edited, 4, 71)]));
    const row = await metaRow('versions', V1.id);
    expect(row).toMatchObject({ rev: 4, seq: 71, base: edited });
    expect(row.incoming).toBeUndefined();
    expect(await repository.getVersion(V1.id)).toEqual(edited);
  });

  it('a newer incoming replaces an older held one, a held answer included, and a pulled incoming carries no answer mark', async () => {
    const repository = await joinedDevice();
    await repository.saveVersion(titled(V1, 'Waiting edit'));
    await repository.applyPulled(page([record('versions', titled(V1, 'Their rev 2'), 2, 70)]));
    await repository.applyPulled(page([record('versions', titled(V1, 'Their rev 3'), 3, 72)]));
    const row = await metaRow('versions', V1.id);
    expect(row.incoming.rev).toBe(3);
    expect(row.incoming.answer).toBeUndefined();
  });

  it('a pulled record at or below the base rev is skipped and writes nothing', async () => {
    const repository = await joinedDevice();
    const before = await rawRead('syncMeta');
    const out = await repository.applyPulled(page([record('recipes', renamed(R1, 'Stale'), 1, 70)], 70));
    expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
    expect(await rawRead('syncMeta')).toEqual(before);
    expect((await repository.getRecipe(R1.id)).name).toBe(R1.name);
  });

  it('sets aside a version whose recipe is not stored and not in the page, with problem recipe (K32)', async () => {
    const repository = await joinedDevice();
    const orphan = { ...structuredClone(V3), id: 'v-orphan', recipeId: 'r-missing', parentVersionId: null, sheetCode: 'ABCD-EFGH' };
    const out = await repository.applyPulled(page([record('versions', orphan, 1, 80)]));
    expect(out.setAside).toEqual([{ tbl: 'versions', id: 'v-orphan', recipeId: null }]);
    expect(await repository.getVersion('v-orphan')).toBeUndefined();
    const [note] = await noteRows();
    expect(note.key).toBe('setAside:versions:v-orphan');
    expect(note.problems.join(' ')).toMatch(/recipeId/);
    expect(note.incoming).toEqual({ rev: 1, seq: 80, body: orphan });
  });

  it('applies a version and its recipe in one page, in either order', async () => {
    const repository = await joinedDevice();
    const newRecipe = { id: 'r-two', name: 'Two', description: '' };
    const newVersion = { ...structuredClone(V3), id: 'v-two', recipeId: 'r-two', parentVersionId: null, sheetCode: 'ABCD-EFGH' };
    const out = await repository.applyPulled(page([record('versions', newVersion, 1, 81), record('recipes', newRecipe, 1, 82)]));
    expect(out.setAside).toEqual([]);
    expect(await repository.getVersion('v-two')).toEqual(newVersion);
    expect(await repository.getRecipe('r-two')).toEqual(newRecipe);
  });

  it('sets aside a batch whose version was set aside in the same page, and lands it at a later retry (K32)', async () => {
    const repository = await joinedDevice();
    const lonely = { ...structuredClone(V3), id: 'v-lonely', recipeId: 'r-late', parentVersionId: null, sheetCode: 'ABCD-EFGH' };
    const batch = { ...structuredClone(B3), id: 'b-lonely', versionId: 'v-lonely' };
    const out = await repository.applyPulled(page([record('versions', lonely, 1, 83), record('batches', batch, 1, 84)]));
    expect(out.setAside.map((entry) => entry.id).sort()).toEqual(['b-lonely', 'v-lonely']);
    expect(await repository.getBatch('b-lonely')).toBeUndefined();

    // The recipe arrives on a later page; the next retry lands the version, then the batch.
    await repository.applyPulled(page([record('recipes', { id: 'r-late', name: 'Late', description: '' }, 1, 85)]));
    const retried = await repository.retrySetAside({ openPens: new Set() });
    expect(retried.applied.map((entry) => entry.id).sort()).toEqual(['b-lonely', 'v-lonely']);
    expect(await repository.getVersion('v-lonely')).toEqual(lonely);
    expect(await repository.getBatch('b-lonely')).toEqual(batch);
    expect(await noteRows()).toEqual([]);
  });

  it('sets aside a stored version whose pulled body changes its own sheetCode (K02)', async () => {
    const repository = await joinedDevice();
    const out = await repository.applyPulled(page([record('versions', { ...structuredClone(V1), sheetCode: 'ABCD-EFGH' }, 2, 86)]));
    expect(out.setAside).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
    expect((await repository.getVersion(V1.id)).sheetCode).toBe(V1.sheetCode);
    expect((await noteRows())[0].problems.join(' ')).toMatch(/Sheet code/);
  });

  it('sets aside a version whose sheetCode another stored version holds', async () => {
    const repository = await joinedDevice();
    const clash = { ...structuredClone(V3), id: 'v-clash', parentVersionId: null, sheetCode: V1.sheetCode };
    const out = await repository.applyPulled(page([record('versions', clash, 1, 87)]));
    expect(out.setAside.map((entry) => entry.id)).toEqual(['v-clash']);
    expect(await repository.getVersion('v-clash')).toBeUndefined();
  });

  it('sets aside a version with a schemaVersion above this build, and applies the rest of the page (K32)', async () => {
    const repository = await joinedDevice();
    const newer = { ...structuredClone(V1), schemaVersion: 99 };
    const out = await repository.applyPulled(page([record('versions', newer, 2, 88), record('recipes', renamed(R1, 'Fine'), 2, 89)]));
    expect(out.setAside.map((entry) => entry.id)).toEqual([V1.id]);
    expect(out.applied.map((entry) => entry.id)).toEqual([R1.id]);
  });

  it('a version with an unknown scale key or a batch with a bad snapshot is set aside with a note holding its incoming, and the rest of the page applies', async () => {
    const repository = await joinedDevice();
    const badBatch = { ...structuredClone(B1), snapshot: { rows: [] } };
    const badVersion = { ...structuredClone(V1), declaredAxes: [{ key: 'body', label: 'Body' }] };
    const out = await repository.applyPulled(
      page([record('batches', badBatch, 2, 90), record('versions', badVersion, 2, 91), record('recipes', renamed(R1, 'Fine'), 2, 92)]),
    );
    expect(out.setAside.map((entry) => entry.id).sort()).toEqual([B1.id, V1.id].sort());
    expect(out.applied.map((entry) => entry.id)).toEqual([R1.id]);
    const notes = await noteRows();
    expect(notes.map((note) => note.incoming.body.id).sort()).toEqual([B1.id, V1.id].sort());
    expect((await repository.getBatch(B1.id)).snapshot.rows.length).toBeGreaterThan(0);
  });

  it('a body that is not JSON is set aside with its text as the incoming', async () => {
    const repository = await joinedDevice();
    const out = await repository.applyPulled(page([{ kind: 'record', tbl: 'recipes', id: R1.id, rev: 2, seq: 93, body: '{not json' }]));
    expect(out.setAside).toEqual([{ tbl: 'recipes', id: R1.id, recipeId: R1.id }]);
    expect((await noteRows())[0].incoming.body).toBe('{not json');
  });

  describe('holds', () => {
    it('an open pen on one version holds that version only: a kept draft on another version holds it, and the recipe and a batch of the pen\'s version are applied (261218-ppi)', async () => {
      const repository = await joinedDevice();
      await repository.saveDraft(fittingDraft('plan', V2));
      const out = await repository.applyPulled(
        page([
          record('recipes', renamed(R1, 'Applied, pen on its version'), 2, 100),
          record('versions', titled(V2, 'Held, kept draft'), 2, 101),
          record('batches', tasted(B1, 'Applied, pen on its version'), 2, 102),
        ]),
        { openPens: new Set([`versions:${V1.id}`]) },
      );
      expect(out.applied.map((entry) => `${entry.tbl}:${entry.id}`)).toEqual([`recipes:${R1.id}`, `batches:${B1.id}`]);
      expect(out.held.map((entry) => `${entry.tbl}:${entry.id}`)).toEqual([`versions:${V2.id}`]);
      expect((await repository.getRecipe(R1.id)).name).toBe('Applied, pen on its version');
      expect((await repository.getVersion(V2.id)).sheetTitle).toBe(V2.sheetTitle);
      expect((await metaRow('versions', V2.id)).incoming).toMatchObject({ rev: 2, seq: 101 });
    });

    it('a waiting local record is held with its incoming written, and is in no list when no pen is open and no draft is kept', async () => {
      const repository = await joinedDevice();
      await repository.saveVersion(titled(V3, 'Waiting'));
      const out = await repository.applyPulled(page([record('versions', titled(V3, 'Theirs'), 2, 103)]));
      expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
      expect((await metaRow('versions', V3.id)).incoming).toMatchObject({ rev: 2, seq: 103 });
    });

    it('a waiting local record that also has an open pen on its version is listed held', async () => {
      const repository = await joinedDevice();
      await repository.saveVersion(titled(V3, 'Waiting'));
      const out = await repository.applyPulled(page([record('versions', titled(V3, 'Theirs'), 2, 104)]), { openPens: new Set([`versions:${V3.id}`]) });
      expect(out.held).toEqual([{ tbl: 'versions', id: V3.id, recipeId: R2.id }]);
    });

    it('a version a waiting local batch names is held, so the batch madeFrom stays the body it was made from, whatever order the pull and the send take (CLASH-03)', async () => {
      const repository = await joinedDevice();
      await repository.saveBatch(tasted(B1, 'A waiting batch'));
      const out = await repository.applyPulled(page([record('versions', titled(V1, 'Edited elsewhere'), 2, 105)]));
      expect(out.held).toEqual([]);
      expect(await repository.getVersion(V1.id)).toEqual(V1);
      expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 2 });
      const [waiting] = await repository.waitingChanges();
      expect(waiting.madeFrom.body).toEqual(V1);
    });

    it('a version a waiting next version was made from is held in the same way, in no list, and lands once that version is sent', async () => {
      const repository = await joinedDevice();
      const child = childOf(V3, 'v-child');
      await repository.createVersion(child);
      const out = await repository.applyPulled(page([record('versions', titled(V3, 'Edited elsewhere'), 2, 105)]));
      expect(out.held).toEqual([]);
      expect(await repository.getVersion(V3.id)).toEqual(V3);
      expect((await metaRow('versions', V3.id)).incoming).toMatchObject({ rev: 2 });
      expect((await repository.waitingChanges())[0].madeFrom.body).toEqual(V3);
      expect(await repository.heldBehindDrafts({ openPens: [] })).toEqual([]);
      await repository.applySent([change('versions', child, 'op-c')], [result('op-c', 'applied', 1, 106)]);
      await repository.applyHeld({ openPens: [] });
      expect((await repository.getVersion(V3.id)).sheetTitle).toBe('Edited elsewhere');
    });

    it('guard: a waiting edit of a next version the store holds does not hold its parent', async () => {
      const repository = await joinedDevice();
      const child = childOf(V3, 'v-child');
      await repository.createVersion(child);
      await repository.applySent([change('versions', child, 'op-c')], [result('op-c', 'applied', 1, 60)]);
      await repository.saveVersion(titled(child, 'Edited'));
      await repository.applyPulled(page([record('versions', titled(V3, 'From the store'), 2, 105)]));
      expect((await repository.getVersion(V3.id)).sheetTitle).toBe('From the store');
    });

    it('an incoming equal to the local body is adopted with no record write', async () => {
      const repository = await joinedDevice();
      const spy = vi.spyOn(globalThis.IDBObjectStore.prototype, 'put');
      try {
        const out = await repository.applyPulled(page([record('recipes', structuredClone(R1), 2, 106)]));
        expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
        const tables = spy.mock.contexts.map((store) => store.name);
        expect(tables).not.toContain('recipes');
        expect(tables).toContain('syncMeta');
      } finally {
        spy.mockRestore();
      }
      expect(await metaRow('recipes', R1.id)).toMatchObject({ rev: 2, seq: 106 });
    });
  });

  describe('kept items', () => {
    const kept = (keptId, seq, clearedAt = null) => ({ kind: 'kept', keptId, tbl: 'versions', id: V1.id, why: 'clash', seq, body: JSON.stringify(titled(V1, `copy ${keptId}`)), clearedAt });

    it('lands a kept item in kept, listed once, as new to this device; a second pull of it changes nothing', async () => {
      const repository = await joinedDevice();
      const first = await repository.applyPulled(page([kept('k1', 110)]));
      expect(first.kept).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id, keptId: 'k1', why: 'clash', clearedAt: null }]);
      const rows = await rawRead('kept');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ keptId: 'k1', tbl: 'versions', id: V1.id, why: 'clash', seq: 110, clearedAt: null });
      const second = await repository.applyPulled(page([kept('k1', 110)]));
      expect(second.kept).toEqual([]);
      expect(await rawRead('kept')).toEqual(rows);
    });

    it('a kept item with clearedAt over a local clearPending row sets clearedAt and drops clearPending', async () => {
      const repository = await joinedDevice();
      await repository.applyPulled(page([kept('k1', 110)]));
      const [entry] = await repository.lookAtEntries();
      await repository.clearEntry(entry);
      expect((await rawRead('kept'))[0].clearPending).toBe(true);
      const out = await repository.applyPulled(page([kept('k1', 110, '2026-12-16T10:00:00.000Z')]));
      expect(out.kept).toEqual([]);
      const [row] = await rawRead('kept');
      expect(row.clearedAt).toBe('2026-12-16T10:00:00.000Z');
      expect(row.clearPending).toBeUndefined();
    });

    it('a kept row met first as an only=kept page (moveCursor false) leaves the cursor, and the ordinary page after it moves the cursor and writes the row once (K14)', async () => {
      const repository = await joinedDevice();
      const keptPage = page([kept('k1', 40)], 40);
      const first = await repository.applyPulled(keptPage, { moveCursor: false });
      expect(first.kept).toHaveLength(1);
      expect((await repository.deviceSyncState()).cursor).toBe(30);
      const ordinary = await repository.applyPulled(
        page([...Array.from({ length: 3 }, (_, i) => record('recipes', renamed(R1, `Name ${i}`), 2 + i, 31 + i)), kept('k1', 40)], 40),
      );
      expect(ordinary.kept).toEqual([]);
      expect((await repository.deviceSyncState()).cursor).toBe(40);
      expect(await rawRead('kept')).toHaveLength(1);
    });

    it('two kept rows stored in one applyPulled share one clock value and list higher seq first; a second pull of the same keptId leaves its keptAt as it was (A5)', async () => {
      const repository = await joinedDevice();
      const clock = vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
      try {
        await repository.applyPulled(page([kept('k-low', 120), kept('k-high', 125)]));
        const entries = await repository.lookAtEntries();
        expect(entries.map((entry) => entry.key)).toEqual(['k-high', 'k-low']);
        clock.mockReturnValue(1_700_000_999_999);
        await repository.applyPulled(page([kept('k-low', 120), kept('k-high', 125)]));
      } finally {
        clock.mockRestore();
      }
      expect((await rawRead('kept')).map((row) => row.keptAt)).toEqual([1_700_000_000_000, 1_700_000_000_000]);
    });
  });

  it('applyPulled of items [] moves only the cursor; the same page twice leaves the stores as once', async () => {
    const repository = await joinedDevice();
    await repository.applyPulled(page([], 45));
    expect((await repository.deviceSyncState()).cursor).toBe(45);
    const items = [record('recipes', renamed(R1, 'Twice'), 2, 130), record('versions', titled(V3, 'Twice'), 2, 131)];
    await repository.applyPulled(page(items, 131));
    const after = { meta: await rawRead('syncMeta'), recipes: await repository.listRecipes(), versions: await repository.listVersions(), state: await repository.deviceSyncState() };
    await repository.applyPulled(page(items, 131));
    expect({ meta: await rawRead('syncMeta'), recipes: await repository.listRecipes(), versions: await repository.listVersions(), state: await repository.deviceSyncState() }).toEqual(after);
  });

  it('items apply in seq order and the cursor is the page cursor', async () => {
    const repository = await joinedDevice();
    await repository.applyPulled({
      items: [record('recipes', renamed(R1, 'Second'), 3, 141), record('recipes', renamed(R1, 'First'), 2, 140)],
      cursor: 141,
      next: false,
    });
    expect((await repository.getRecipe(R1.id)).name).toBe('Second');
    expect((await repository.deviceSyncState()).cursor).toBe(141);
  });

  it('never goes through importAll (D-15): no pull opens the eight-store transaction importAll opens, and the method itself is never called', async () => {
    const repository = await joinedDevice();
    await repository.listRecipes();
    const importAll = vi.spyOn(repository, 'importAll');
    const opened = vi.spyOn(globalThis.IDBDatabase.prototype, 'transaction');
    try {
      await repository.applyPulled(page([record('recipes', renamed(R1, 'Pulled'), 2, 150)]));
      await repository.retrySetAside({ openPens: new Set() });
      await repository.applyHeld({ openPens: new Set() });
      await repository.applySent([], [], { openPens: new Set() });
      const importStores = ['recipes', 'versions', 'batches', 'library', 'machines', 'styles', 'scales', 'problems'];
      expect(opened.mock.calls.some(([names]) => Array.isArray(names) && importStores.every((name) => names.includes(name)) && names.length === 8)).toBe(false);
    } finally {
      opened.mockRestore();
    }
    expect(importAll).not.toHaveBeenCalled();
  });
});

describe('retrySetAside and applyHeld', () => {
  it('retrySetAside leaves a note that still fails as it is, whatever pens are open', async () => {
    const repository = await joinedDevice();
    await repository.applyPulled(page([record('versions', { ...structuredClone(V1), sheetCode: 'ABCD-EFGH' }, 2, 160)]));
    expect(await noteRows()).toHaveLength(1);
    expect(await repository.retrySetAside({ openPens: new Set([`versions:${V1.id}`]) })).toEqual({ applied: [], held: [] });
    expect(await noteRows()).toHaveLength(1);
  });

  it('retrySetAside applies a note incoming once the stored version holding its Sheet code has another code, and removes the note', async () => {
    const repository = await joinedDevice();
    const clash = { ...structuredClone(V3), id: 'v-clash', parentVersionId: null, sheetCode: V1.sheetCode };
    await repository.applyPulled(page([record('versions', clash, 1, 161)]));
    expect(await noteRows()).toHaveLength(1);
    // A pulled newer body of V1 with another code is refused too (a code never changes), so V1 keeps its code and the note stays.
    await repository.retrySetAside({ openPens: new Set() });
    expect(await noteRows()).toHaveLength(1);
    // The stored holder is replaced by a device-side write (an import is one way a code can change before any base).
    const holder = await repository.getVersion(V1.id);
    await repository.putAll([{ ...holder, sheetCode: 'WXYZ-1234' }]);
    const out = await repository.retrySetAside({ openPens: new Set() });
    expect(out.applied).toEqual([{ tbl: 'versions', id: 'v-clash', recipeId: R2.id }]);
    expect(await repository.getVersion('v-clash')).toEqual(clash);
    expect(await noteRows()).toEqual([]);
  });

  it('retrySetAside moves the incoming of a note that now passes to the syncMeta row when a pen is open on its version (K30)', async () => {
    const repository = await joinedDevice();
    const clash = { ...structuredClone(V3), id: 'v-clash', parentVersionId: null, sheetCode: V1.sheetCode };
    await repository.applyPulled(page([record('versions', clash, 1, 162)]));
    await repository.putAll([{ ...(await repository.getVersion(V1.id)), sheetCode: 'WXYZ-1234' }]);
    // The version is on this device with a pen open (an own, unsent record), so the incoming is held, not written.
    await repository.saveVersion({ ...clash, sheetTitle: 'My own' });
    const out = await repository.retrySetAside({ openPens: new Set(['versions:v-clash']) });
    expect(out.held).toEqual([{ tbl: 'versions', id: 'v-clash', recipeId: R2.id }]);
    expect((await metaRow('versions', 'v-clash')).incoming).toMatchObject({ rev: 1, seq: 162 });
    expect((await repository.getVersion('v-clash')).sheetTitle).toBe('My own');
    expect(await noteRows()).toEqual([]);
  });

  it('a later pull of the same record replaces the note incoming', async () => {
    const repository = await joinedDevice();
    const bad = { ...structuredClone(V1), schemaVersion: 99 };
    await repository.applyPulled(page([record('versions', bad, 2, 170)]));
    await repository.applyPulled(page([record('versions', { ...bad, sheetTitle: 'newer' }, 3, 171)]));
    const notes = await noteRows();
    expect(notes).toHaveLength(1);
    expect(notes[0].incoming).toMatchObject({ rev: 3, seq: 171 });
  });

  it('applyHeld: a held version edit while a waiting local batch names the version stays held', async () => {
    const repository = await joinedDevice();
    await repository.saveVersion(titled(V1, 'Waiting edit'));
    await repository.applyPulled(page([record('versions', titled(V1, 'Theirs'), 2, 180)]));
    // The edit was sent and answered applied at rev 3; a batch now waits on the version.
    await repository.applySent([change('versions', titled(V1, 'Waiting edit'), 'op')], [result('op', 'applied', 3, 181)], { openPens: new Set() });
    await repository.saveBatch(tasted(B1, 'A waiting batch'));
    // Put a held incoming newer than the base back on the row by pulling after the answer.
    await repository.applyPulled(page([record('versions', titled(V1, 'Theirs two'), 4, 182)]));
    expect((await repository.getVersion(V1.id)).sheetTitle).toBe('Waiting edit');
    const out = await repository.applyHeld({ openPens: new Set() });
    expect(out).toEqual({ applied: [] });
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 4 });
  });

  it('applyHeld: a held pulled incoming at or below the base rev is cleared without a write (K29)', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'Waiting');
    await repository.saveVersion(edited);
    await repository.applyPulled(page([record('versions', titled(V1, 'Their six'), 6, 191)]));
    // The store then moved the version on to rev 7 (a D-11 restore, say); its answer carries a seq below the held one.
    await repository.applySent([change('versions', edited, 'op')], [result('op', 'applied', 7, 190)], { openPens: new Set() });
    const row = await metaRow('versions', V1.id);
    expect(row.rev).toBe(7);
    expect(row.incoming).toMatchObject({ rev: 6, seq: 191 });
    expect(await repository.applyHeld({ openPens: new Set() })).toEqual({ applied: [] });
    expect(await repository.getVersion(V1.id)).toEqual(edited);
    expect((await metaRow('versions', V1.id)).incoming).toBeUndefined();
  });

  it('applyHeld: a held answer below the base rev is cleared likewise, and a held answer at the base rev is never cleared as stale', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'My late edit');
    const storeBody = titled(V1, 'The store version');
    await repository.saveVersion(edited);
    await repository.applySent([change('versions', edited, 'op')], [result('op', 'late', 1, 57, storeBody)], { openPens: new Set([`versions:${V1.id}`]) });
    // At the base rev with the pen still open: stays held (not skipped).
    await repository.applyHeld({ openPens: new Set([`versions:${V1.id}`]) });
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 1, answer: true });
    // The base then moves past it with a lower seq: the held answer is below the base rev and goes without a write.
    await repository.saveVersion(titled(V1, 'Saved from the pen'));
    await repository.applySent([change('versions', titled(V1, 'Saved from the pen'), 'op2')], [result('op2', 'applied', 2, 56)], { openPens: new Set([`versions:${V1.id}`]) });
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 1, answer: true });
    await repository.applyHeld({ openPens: new Set() });
    expect((await metaRow('versions', V1.id)).incoming).toBeUndefined();
    expect((await repository.getVersion(V1.id)).sheetTitle).toBe('Saved from the pen');
  });

  it('applyHeld applies a held recipe once its Rename closes and its local body equals its base; one whose pen saved stays held', async () => {
    const repository = await joinedDevice();
    await repository.applyPulled(page([record('recipes', renamed(R1, 'Theirs'), 2, 200)]), { openPens: new Set([`recipes:${R1.id}`]) });
    expect((await repository.getRecipe(R1.id)).name).toBe(R1.name);
    expect(await repository.applyHeld({ openPens: new Set([`recipes:${R1.id}`]) })).toEqual({ applied: [] });
    const out = await repository.applyHeld({ openPens: new Set() });
    expect(out.applied).toEqual([{ tbl: 'recipes', id: R1.id, recipeId: R1.id }]);
    expect((await repository.getRecipe(R1.id)).name).toBe('Theirs');

    await repository.applyPulled(page([record('recipes', renamed(R1, 'Theirs again'), 3, 201)]), { openPens: new Set([`recipes:${R1.id}`]) });
    await repository.saveRecipe(renamed(R1, 'Saved from the pen'));
    expect(await repository.applyHeld({ openPens: new Set() })).toEqual({ applied: [] });
    expect((await metaRow('recipes', R1.id)).incoming).toMatchObject({ rev: 3 });
  });

  it('guard: another device\'s rename waits behind a kept edit; a Save that leaves the name and description alone lets it in, one that changed them leaves it held (bug-rename-blocks-kept-edit)', async () => {
    for (const [description, lands] of [['', true], ['Typed here.', false]]) {
      globalThis.indexedDB = new IDBFactory();
      const repository = createRepository();
      const recipe = { id: 'r-first', name: 'First', description: '' };
      const version = { ...structuredClone(V3), id: 'v-first', recipeId: 'r-first', parentVersionId: null, sheetCode: 'ABCD-EFGH' };
      await repository.applyFirstCopy(copyOf({ recipes: [recipe], versions: [version], batches: [] }));
      await repository.saveDraft(fittingEdit(version, recipe));

      const out = await repository.applyPulled(page([record('recipes', renamed(recipe, 'Theirs'), 2, 210)]), { openPens: new Set() });
      expect(out.held).toEqual([{ tbl: 'recipes', id: 'r-first', recipeId: 'r-first' }]);
      expect(await repository.getRecipe('r-first')).toEqual(recipe);

      const saved = await repository.saveFirstVersionOver({
        recipe: { ...recipe, description },
        version: { ...version, versionLabel: 'Edited' },
        expected: { recipe, version },
      });
      expect(saved).toEqual({ saved: true });
      await repository.applyHeld({ openPens: new Set() });
      expect((await repository.getRecipe('r-first')).name).toBe(lands ? 'Theirs' : 'First');
      expect((await repository.waitingChanges()).map((row) => row.tbl).sort()).toEqual(lands ? ['versions'] : ['recipes', 'versions']);
    }
  });
});

// ------------------------------------------------------------------------------------------------------------
// Plan 17-19, A2: a send whose answer never came back is settled before anything newer is decided or sent
// ------------------------------------------------------------------------------------------------------------
describe('an unanswered send is settled first (plan 17-19, A2)', () => {
  it('the three-step case: send X, lose the reply, revert to the base, another device saves Y, pull', async () => {
    const repository = await joinedDevice();
    const x = titled(V1, 'Sent, reply lost');
    const y = titled(V1, 'Another device after the send');
    await repository.saveVersion(x);
    await repository.markSent([change('versions', x, 'op-x')]);
    await repository.saveVersion(structuredClone(V1));
    const before = await metaRow('versions', V1.id);

    const out = await repository.applyPulled(page([record('versions', y, 3, 70)]));

    expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    const after = await metaRow('versions', V1.id);
    expect(after.incoming).toEqual({ rev: 3, seq: 70, body: y });
    expect({ rev: after.rev, seq: after.seq, base: after.base, sent: after.sent }).toEqual({
      rev: before.rev,
      seq: before.seq,
      base: before.base,
      sent: { opKey: 'op-x', body: x },
    });
    expect(await repository.waitingCount()).toBe(1);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 1, body: x }]);
  });

  // A version whose first save was sent, its reply lost, then reverted to the base, then another device's body pulled.
  async function lostThenReverted() {
    const repository = await joinedDevice();
    const x = titled(V1, 'Sent, reply lost');
    const y = titled(V1, 'Another device after the send');
    await repository.saveVersion(x);
    await repository.markSent([change('versions', x, 'op-x')]);
    await repository.saveVersion(structuredClone(V1));
    await repository.applyPulled(page([record('versions', y, 3, 70)]));
    return { repository, x, y };
  }

  it('the three-step case, to its end: the first answer moves the base to X and keeps the held Y, the revert is then listed and sent, and its clash answer drops Y', async () => {
    const { repository, x, y } = await lostThenReverted();
    await repository.applySent([change('versions', x, 'op-x')], [result('op-x', 'applied', 2, 60)], { openPens: new Set() });
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    expect(await metaRow('versions', V1.id)).toEqual({
      key: `versions:${V1.id}`,
      tbl: 'versions',
      id: V1.id,
      rev: 2,
      seq: 60,
      base: x,
      incoming: { rev: 3, seq: 70, body: y },
    });
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 2, body: V1 }]);

    await repository.applySent([change('versions', V1, 'op-r')], [result('op-r', 'clash', 4, 71, V1, { keptIds: ['k-y'] })], { openPens: new Set() });
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    expect(await metaRow('versions', V1.id)).toEqual({ key: `versions:${V1.id}`, tbl: 'versions', id: V1.id, rev: 4, seq: 71, base: V1 });
    expect(await repository.waitingChanges()).toEqual([]);
    expect(await repository.waitingCount()).toBe(0);
  });

  it('the merged-answer variant: a batch tasting sent and merged at the store, the reply lost, the tasting reverted, the merged body pulled', async () => {
    const repository = await joinedDevice();
    const mine = tasted(B1, 'my tasting');
    const theirChurn = churned(B1, 'their churn note');
    const merged = { ...theirChurn, tasting: mine.tasting };
    await repository.saveBatch(mine);
    await repository.markSent([change('batches', mine, 'op-m')]);
    await repository.saveBatch(structuredClone(B1));
    await repository.applyPulled(page([record('batches', merged, 3, 70)]));

    expect(await repository.getBatch(B1.id)).toEqual(B1);
    expect((await metaRow('batches', B1.id)).incoming).toEqual({ rev: 3, seq: 70, body: merged });
    expect(await repository.waitingChanges()).toEqual([
      { tbl: 'batches', id: B1.id, baseRev: 1, base: B1, body: mine, madeFrom: { versionId: V1.id, body: V1 } },
    ]);

    // The replay's merged answer: the base moves to the sent body at the answer's rev, the batch stays the revert (K36).
    await repository.applySent([change('batches', mine, 'op-m')], [result('op-m', 'merged', 3, 70, merged)], { openPens: new Set() });
    expect(await repository.getBatch(B1.id)).toEqual(B1);
    expect(await metaRow('batches', B1.id)).toEqual({ key: `batches:${B1.id}`, tbl: 'batches', id: B1.id, rev: 3, seq: 70, base: mine });
    expect(await repository.waitingChanges()).toEqual([
      { tbl: 'batches', id: B1.id, baseRev: 3, base: mine, body: B1, madeFrom: { versionId: V1.id, body: V1 } },
    ]);

    // The revert, sent against that base, is a change to the tasting part alone: the store lands the other device's churn with it.
    const landed = { ...theirChurn, tasting: B1.tasting };
    await repository.applySent([change('batches', B1, 'op-r')], [result('op-r', 'merged', 4, 71, landed)], { openPens: new Set() });
    expect(await repository.getBatch(B1.id)).toEqual(landed);
    expect(await metaRow('batches', B1.id)).toMatchObject({ rev: 4, seq: 71, base: landed });
    expect(await repository.waitingChanges()).toEqual([]);
    expect(await rawRead('kept')).toEqual([]);
    expect(await noteRows()).toEqual([]);
  });

  it('a second save after a lost reply, then another device\'s write pulled: the first save is listed, and after its answer the second', async () => {
    const repository = await joinedDevice();
    const first = titled(V1, 'First save');
    const second = titled(V1, 'Second save');
    await repository.saveVersion(first);
    await repository.markSent([change('versions', first, 'op-1')]);
    await repository.saveVersion(second);
    const out = await repository.applyPulled(page([record('versions', titled(V1, 'Another device'), 3, 70)]));
    expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
    expect(await repository.getVersion(V1.id)).toEqual(second);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 1, body: first }]);

    await repository.applySent([change('versions', first, 'op-1')], [result('op-1', 'applied', 2, 60)], { openPens: new Set() });
    expect(await metaRow('versions', V1.id)).toMatchObject({ rev: 2, seq: 60, base: first });
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 2, body: second }]);
  });

  it('a record whose body still equals its sent body is listed once, as for a plain retry of a send that never arrived', async () => {
    const repository = await joinedDevice();
    const x = titled(V1, 'Sent');
    await repository.saveVersion(x);
    await repository.markSent([change('versions', x, 'op-x')]);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 1, body: x }]);
    expect(await repository.waitingCount()).toBe(1);
  });

  it('a version named by a batch that has an unanswered send and equals its base is held when pulled', async () => {
    const repository = await joinedDevice();
    await repository.markSent([change('batches', B1, 'op-b')]);
    const out = await repository.applyPulled(page([record('versions', titled(V1, 'Edited elsewhere'), 2, 70)]));
    expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ rev: 2, seq: 70 });
  });

  it('applyHeld while the sent mark is on the row leaves the held incoming held', async () => {
    const { repository, y } = await lostThenReverted();
    expect(await repository.applyHeld({ openPens: new Set() })).toEqual({ applied: [] });
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    const row = await metaRow('versions', V1.id);
    expect(row.incoming).toEqual({ rev: 3, seq: 70, body: y });
    expect(row.sent).toMatchObject({ opKey: 'op-x' });
  });

  it('a replay answered refused while the record equals its base clears the sent mark and writes no unsent note', async () => {
    const repository = await joinedDevice();
    const x = titled(V1, 'Sent and refused');
    await repository.saveVersion(x);
    await repository.markSent([change('versions', x, 'op-x')]);
    await repository.saveVersion(structuredClone(V1));
    await repository.applySent([change('versions', x, 'op-x')], [result('op-x', 'refused', 0, 0, null, { reason: 'sheetcode' })], { openPens: new Set() });
    expect(await noteRows()).toEqual([]);
    expect((await metaRow('versions', V1.id)).sent).toBeUndefined();
    expect(await repository.waitingCount()).toBe(0);
    expect(await repository.waitingChanges()).toEqual([]);
  });

  it('a replay answered refused while the record holds another body that differs from its base writes the unsent note as built', async () => {
    const repository = await joinedDevice();
    const x = titled(V1, 'Sent and refused');
    const later = titled(V1, 'Changed again after the send');
    await repository.saveVersion(x);
    await repository.markSent([change('versions', x, 'op-x')]);
    await repository.saveVersion(later);
    await repository.applySent([change('versions', x, 'op-x')], [result('op-x', 'refused', 0, 0, null, { reason: 'sheetcode' })], { openPens: new Set() });
    const [note] = await noteRows();
    expect(note).toMatchObject({ key: `unsent:versions:${V1.id}`, kind: 'unsent', reason: 'sheetcode', body: x });
    expect((await metaRow('versions', V1.id)).sent).toBeUndefined();
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'versions', id: V1.id, baseRev: 1, body: later }]);
  });

  it('a replay whose own answer is lost again changes nothing: markSent with the same opKey and body leaves the row and the list as they were (SYNC-03)', async () => {
    const { repository, x } = await lostThenReverted();
    const row = await rawRead('syncMeta');
    const waiting = await repository.waitingChanges();
    const count = await repository.waitingCount();
    await repository.markSent([change('versions', x, 'op-x')]);
    expect(await rawRead('syncMeta')).toEqual(row);
    expect(await repository.waitingChanges()).toEqual(waiting);
    expect(await repository.waitingCount()).toBe(count);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Plan 17-19, A25: the pens are read at the write, and a batch save is checked against what its pen read
// ------------------------------------------------------------------------------------------------------------
describe('the pens are read at the write (plan 17-19, A25)', () => {
  it("a pen opened after the guard's read: applyPulled given a function over an empty set holds a version whose pen opens before the promise is awaited", async () => {
    const repository = await joinedDevice();
    const pens = new Set();
    const promise = repository.applyPulled(page([record('versions', titled(V3, 'Theirs'), 2, 70)]), { openPens: () => new Set(pens) });
    pens.add(`versions:${V3.id}`);
    const out = await promise;
    expect(out.held).toEqual([{ tbl: 'versions', id: V3.id, recipeId: R2.id }]);
    expect(out.applied).toEqual([]);
    expect(await repository.getVersion(V3.id)).toEqual(V3);
    expect((await metaRow('versions', V3.id)).incoming).toMatchObject({ rev: 2, seq: 70 });
  });

  it('the function is called at each record\'s decision: a pen that opens while the first record is decided holds the second', async () => {
    const repository = await joinedDevice();
    const pens = new Set();
    let calls = 0;
    const openPens = () => {
      calls += 1;
      const seen = new Set(pens);
      if (calls === 1) pens.add(`versions:${V2.id}`);
      return seen;
    };
    const out = await repository.applyPulled(
      page([record('versions', titled(V1, 'First'), 2, 70), record('versions', titled(V2, 'Second'), 2, 71)]),
      { openPens },
    );
    expect(out.applied).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
    expect(out.held).toEqual([{ tbl: 'versions', id: V2.id, recipeId: R1.id }]);
    expect(await repository.getVersion(V2.id)).toEqual(V2);
  });

  it("a pen opened after the guard's read: applySent holds a merged answer for a batch whose amend pen opens after the call", async () => {
    const repository = await joinedDevice();
    const mine = churned(B1, 'my churn note');
    const merged = { ...mine, tasting: tasted(B1, 'their tasting').tasting };
    await repository.saveBatch(mine);
    const pens = new Set();
    const promise = repository.applySent([change('batches', mine, 'op')], [result('op', 'merged', 2, 72, merged)], { openPens: () => new Set(pens) });
    pens.add(`batches:${B1.id}`);
    const out = await promise;
    expect(out.held).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
    expect(out.applied).toEqual([]);
    expect(await repository.getBatch(B1.id)).toEqual(mine);
    expect((await metaRow('batches', B1.id)).incoming).toMatchObject({ rev: 2, seq: 72, answer: true });
  });

  it("a pen opened after the guard's read: applyHeld leaves a held recipe held while its Rename is open, and retrySetAside holds a record whose pen opens after the call", async () => {
    const repository = await joinedDevice();
    await repository.applyPulled(page([record('recipes', renamed(R1, 'Theirs'), 2, 73)]), { openPens: new Set([`recipes:${R1.id}`]) });
    const pens = new Set();
    const heldRun = repository.applyHeld({ openPens: () => new Set(pens) });
    pens.add(`recipes:${R1.id}`);
    expect(await heldRun).toEqual({ applied: [] });
    expect((await repository.getRecipe(R1.id)).name).toBe(R1.name);
    expect((await metaRow('recipes', R1.id)).incoming).toMatchObject({ rev: 2, seq: 73 });

    const clash = { ...structuredClone(V3), id: 'v-clash', parentVersionId: null, sheetCode: V1.sheetCode };
    await repository.applyPulled(page([record('versions', clash, 1, 74)]));
    await repository.putAll([{ ...(await repository.getVersion(V1.id)), sheetCode: 'WXYZ-1234' }]);
    await repository.saveVersion({ ...clash, sheetTitle: 'My own' });
    const later = new Set();
    const retryRun = repository.retrySetAside({ openPens: () => new Set(later) });
    later.add('versions:v-clash');
    const out = await retryRun;
    expect(out.held).toEqual([{ tbl: 'versions', id: 'v-clash', recipeId: R2.id }]);
    expect((await repository.getVersion('v-clash')).sheetTitle).toBe('My own');
  });

  it('a Set and a list behave as before, and a kept draft still guards its version when openPens is a function answering nothing', async () => {
    const repository = await joinedDevice();
    const asList = await repository.applyPulled(page([record('versions', titled(V3, 'Theirs'), 2, 75)]), { openPens: [`versions:${V3.id}`] });
    expect(asList.held).toEqual([{ tbl: 'versions', id: V3.id, recipeId: R2.id }]);
    const asSet = await repository.applyPulled(page([record('versions', titled(V3, 'Theirs again'), 3, 76)]), { openPens: new Set([`versions:${V3.id}`]) });
    expect(asSet.held).toHaveLength(1);

    await repository.saveDraft(fittingDraft('plan', V2));
    const out = await repository.applyPulled(page([record('versions', titled(V2, 'Held by a draft'), 2, 77)]), { openPens: () => new Set() });
    expect(out.held).toEqual([{ tbl: 'versions', id: V2.id, recipeId: R1.id }]);
    expect(await repository.getVersion(V2.id)).toEqual(V2);
  });
});

describe('saveBatch checked against what its pen read (plan 17-19, A25)', () => {
  const fires = (repository) => {
    const listener = vi.fn();
    repository.subscribeStoreChange(listener);
    return listener;
  };

  it('with no expected, and with expected equal to the stored batch, the batch is put as before and its key resolves', async () => {
    const repository = await joinedDevice();
    const first = tasted(B1, 'no expected');
    expect(await repository.saveBatch(first)).toBe(B1.id);
    expect(await repository.getBatch(B1.id)).toEqual(first);
    const second = tasted(B1, 'expected equal');
    expect(await repository.saveBatch(second, { expected: first })).toBe(B1.id);
    expect(await repository.getBatch(B1.id)).toEqual(second);
    expect((await repository.waitingChanges())[0].body).toEqual(second);
  });

  it('the other part changed under the pen: the pen\'s part and the pulled part both stand, and the next send carries the batch the pen read as its base', async () => {
    const repository = await joinedDevice();
    const theirChurn = churned(B1, 'their churn note');
    await repository.applyPulled(page([record('batches', theirChurn, 2, 70)]));
    const pen = tasted(B1, 'the pen tasting');
    expect(await repository.saveBatch(pen, { expected: B1 })).toBe(B1.id);
    const stored = await repository.getBatch(B1.id);
    expect(stored).toEqual({ ...theirChurn, tasting: pen.tasting, changed: pen.changed });
    expect(await metaRow('batches', B1.id)).toEqual({ key: `batches:${B1.id}`, tbl: 'batches', id: B1.id, rev: 2, seq: 70, base: B1 });
    expect(await repository.waitingChanges()).toEqual([
      { tbl: 'batches', id: B1.id, baseRev: 2, base: B1, body: stored, madeFrom: { versionId: V1.id, body: V1 } },
    ]);
  });

  it('the same part changed under the pen: the pen\'s part stands, and the next send carries the batch the pen read as its base so the store keeps the other as a copy', async () => {
    const repository = await joinedDevice();
    const theirTasting = tasted(B1, 'their tasting');
    await repository.applyPulled(page([record('batches', theirTasting, 2, 70)]));
    const pen = tasted(B1, 'the pen tasting');
    await repository.saveBatch(pen, { expected: B1 });
    expect(await repository.getBatch(B1.id)).toEqual({ ...theirTasting, tasting: pen.tasting, changed: pen.changed });
    expect(await metaRow('batches', B1.id)).toMatchObject({ rev: 2, seq: 70, base: B1 });
    const [waiting] = await repository.waitingChanges();
    expect(waiting).toMatchObject({ baseRev: 2, base: B1 });
    const clash = decideChange({
      change: { ...waiting, size: JSON.stringify(waiting.body).length },
      current: { rev: 2, seq: 70, body: theirTasting },
      links: { version: { rev: 1, body: V1 }, versionLocked: false },
    });
    expect(clash.outcome).toBe('clash');
    expect(clash.keep).toMatchObject({ why: 'clash', body: theirTasting });
  });

  it('the pen changed nothing against what it read while the batch changed under it: the stored batch and its base are left, nothing waits, nothing fires', async () => {
    const repository = await joinedDevice();
    const theirChurn = churned(B1, 'their churn note');
    await repository.applyPulled(page([record('batches', theirChurn, 2, 70)]));
    const row = await rawRead('syncMeta');
    const listener = fires(repository);
    expect(await repository.saveBatch(structuredClone(B1), { expected: B1 })).toBe(B1.id);
    expect(await repository.getBatch(B1.id)).toEqual(theirChurn);
    expect(await rawRead('syncMeta')).toEqual(row);
    expect(await repository.waitingChanges()).toEqual([]);
    expect(listener).not.toHaveBeenCalled();
  });

  it('the stored batch differs from expected and from its base (this device\'s own unsent save): the save is merged by part and the base is left', async () => {
    const repository = await joinedDevice();
    const own = churned(B1, 'own churn from another tab');
    await repository.saveBatch(own);
    const pen = tasted(B1, 'the pen tasting');
    await repository.saveBatch(pen, { expected: B1 });
    expect(await repository.getBatch(B1.id)).toEqual({ ...own, tasting: pen.tasting, changed: pen.changed });
    expect(await metaRow('batches', B1.id)).toMatchObject({ rev: 1, base: B1 });
  });

  it('a row with a sent mark keeps its base whatever the save does', async () => {
    const repository = await joinedDevice();
    const theirChurn = churned(B1, 'their churn note');
    await repository.applyPulled(page([record('batches', theirChurn, 2, 70)]));
    await repository.markSent([change('batches', theirChurn, 'op')]);
    const pen = tasted(B1, 'the pen tasting');
    await repository.saveBatch(pen, { expected: B1 });
    expect(await repository.getBatch(B1.id)).toEqual({ ...theirChurn, tasting: pen.tasting, changed: pen.changed });
    expect(await metaRow('batches', B1.id)).toMatchObject({ rev: 2, seq: 70, base: theirChurn, sent: { opKey: 'op' } });
  });

  it('the store-change signal fires once for a save that writes, and the save is never refused for a changed batch', async () => {
    const repository = await joinedDevice();
    await repository.applyPulled(page([record('batches', churned(B1, 'their churn note'), 2, 70)]));
    const listener = fires(repository);
    await expect(repository.saveBatch(tasted(B1, 'the pen tasting'), { expected: B1 })).resolves.toBe(B1.id);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Plan 17-19, F1: a Rename is checked against what its form read
// ------------------------------------------------------------------------------------------------------------
describe('saveRecipe checked against what its form read (plan 17-19, F1, D-09)', () => {
  const described = (recipe, description) => ({ ...structuredClone(recipe), description });
  const fires = (repository) => {
    const listener = vi.fn();
    repository.subscribeStoreChange(listener);
    return listener;
  };
  // R1 as first copied, then another device's name (or `pulled`) landed at rev 2 through a pull with no pen.
  async function pulledOver(pulled = renamed(R1, 'Named on another device')) {
    const repository = await joinedDevice();
    await repository.applyPulled(page([record('recipes', pulled, 2, 70)]));
    return { repository, pulled };
  }

  it('with no expected, and with expected equal to the stored recipe, the recipe is put as before and its key resolves', async () => {
    const repository = await joinedDevice();
    const first = renamed(R1, 'No expected');
    expect(await repository.saveRecipe(first)).toBe(R1.id);
    expect(await repository.getRecipe(R1.id)).toEqual(first);
    const second = renamed(R1, 'Expected equal');
    expect(await repository.saveRecipe(second, { expected: first })).toBe(R1.id);
    expect(await repository.getRecipe(R1.id)).toEqual(second);
    expect((await metaRow('recipes', R1.id)).rev).toBe(1);
  });

  it('a Rename over a recipe that changed under its form', async () => {
    const { repository, pulled } = await pulledOver();
    const form = renamed(R1, 'Renamed from a stale form');
    expect(await repository.saveRecipe(form, { expected: R1 })).toBe(R1.id);
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    const row = await metaRow('recipes', R1.id);
    expect(row).toMatchObject({ rev: 1, seq: 70, base: R1 });
    expect(row.sent).toBeUndefined();
    expect(await repository.waitingCount()).toBe(1);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 1, body: form }]);
    expect(row.incoming).toEqual({ rev: 2, seq: 70, body: pulled });
  });

  // Fault 7 (17.1): only what the maker changed in the form is written.
  it('two windows each change another field: both keep their change, whoever saves first, and one field changed by both is the last Save\'s', async () => {
    const repository = await joinedDevice();
    const name = renamed(R1, 'New name');
    const words = described(R1, 'New description');
    await repository.saveRecipe(name, { expected: R1 });
    await repository.saveRecipe(words, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(described(name, 'New description'));
    await repository.saveRecipe(R1);
    await repository.saveRecipe(words, { expected: R1 });
    await repository.saveRecipe(name, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(described(name, 'New description'));
    await repository.saveRecipe(renamed(R1, 'Last'), { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(renamed(words, 'Last'));
  });

  it('the same once the first Save has been sent and answered: no clash, and it goes out at the new rev', async () => {
    const repository = await joinedDevice();
    const name = renamed(R1, 'New name');
    await repository.saveRecipe(name, { expected: R1 });
    await repository.applySent([change('recipes', name, 'op')], [result('op', 'applied', 2, 60)], { openPens: new Set() });
    await repository.saveRecipe(described(R1, 'New description'), { expected: R1 });
    const both = described(name, 'New description');
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 2, body: both }]);
    expect((await metaRow('recipes', R1.id)).incoming).toBeUndefined();
  });

  it("another device's description landed under a form that changes the name: both stand, and it is an ordinary change", async () => {
    const { repository, pulled } = await pulledOver(described(R1, 'Another device wrote this description'));
    await repository.saveRecipe(renamed(R1, 'Renamed from a stale form'), { expected: R1 });
    const both = renamed(pulled, 'Renamed from a stale form');
    expect(await repository.getRecipe(R1.id)).toEqual(both);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 2, body: both }]);
  });

  it("the store's answer to a stale Rename", async () => {
    const { repository, pulled } = await pulledOver();
    const form = renamed(R1, 'Renamed from a stale form');
    await repository.saveRecipe(form, { expected: R1 });
    const [listed] = await repository.waitingChanges();
    const decided = decideChange({ change: { ...listed, size: JSON.stringify(listed.body).length }, current: { rev: 2, seq: 70, body: pulled }, links: {} });
    expect(decided.outcome).toBe('clash');
    expect(decided.body).toEqual(form);
    expect(decided.keep).toMatchObject({ why: 'clash', body: pulled });

    const out = await repository.applySent([change('recipes', form, 'op')], [result('op', 'clash', 3, 72, decided.body, { keptIds: ['k-recipe'] })], { openPens: new Set() });
    expect(out).toEqual({ applied: [], held: [] });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await metaRow('recipes', R1.id)).toEqual({ key: `recipes:${R1.id}`, tbl: 'recipes', id: R1.id, rev: 3, seq: 72, base: form });
    expect(await repository.waitingChanges()).toEqual([]);
  });

  it('after the stale Rename and before its send, the pulled recipe delivered again at rev 2 is held for the waiting Rename, and the answer at rev 3 drops it', async () => {
    const { repository, pulled } = await pulledOver();
    const form = renamed(R1, 'Renamed from a stale form');
    await repository.saveRecipe(form, { expected: R1 });
    const out = await repository.applyPulled(page([record('recipes', pulled, 2, 70)]));
    expect(out).toEqual({ applied: [], held: [], kept: [], setAside: [] });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect((await metaRow('recipes', R1.id)).incoming).toMatchObject({ rev: 2, seq: 70, body: pulled });
    await repository.applySent([change('recipes', form, 'op')], [result('op', 'clash', 3, 72, form, { keptIds: ['k-recipe'] })], { openPens: new Set() });
    expect((await metaRow('recipes', R1.id)).incoming).toBeUndefined();
  });

  it('the form changed nothing against what it read while the recipe changed under it: the stored recipe and its row are left, nothing waits and nothing fires', async () => {
    const { repository, pulled } = await pulledOver();
    const row = await rawRead('syncMeta');
    const listener = fires(repository);
    expect(await repository.saveRecipe(structuredClone(R1), { expected: R1 })).toBe(R1.id);
    expect(await repository.getRecipe(R1.id)).toEqual(pulled);
    expect(await rawRead('syncMeta')).toEqual(row);
    expect(await repository.waitingCount()).toBe(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it("the form's recipe equals the stored one (the maker typed what the other device saved): nothing is written and nothing waits", async () => {
    const { repository, pulled } = await pulledOver();
    const row = await rawRead('syncMeta');
    const listener = fires(repository);
    await repository.saveRecipe(structuredClone(pulled), { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(pulled);
    expect(await rawRead('syncMeta')).toEqual(row);
    expect(await repository.waitingCount()).toBe(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it("the stored recipe differs from expected and from its base (this device's own unsent Rename, as from another tab): the form's recipe is put and the row is left", async () => {
    const repository = await joinedDevice();
    await repository.saveRecipe(renamed(R1, 'Renamed in the other tab'));
    const row = await rawRead('syncMeta');
    const form = renamed(R1, 'Renamed in this tab');
    await repository.saveRecipe(form, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await rawRead('syncMeta')).toEqual(row);
  });

  it('a recipe row with a sent mark keeps its base and rev whatever the Rename does', async () => {
    const { repository, pulled } = await pulledOver();
    await repository.markSent([change('recipes', pulled, 'op')]);
    const before = await metaRow('recipes', R1.id);
    const form = renamed(R1, 'Renamed from a stale form');
    await repository.saveRecipe(form, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await metaRow('recipes', R1.id)).toEqual(before);
  });

  it('the store-change signal fires once for a Rename that writes, and the save is never refused for a changed recipe', async () => {
    const { repository } = await pulledOver();
    const listener = fires(repository);
    await expect(repository.saveRecipe(renamed(R1, 'Renamed from a stale form'), { expected: R1 })).resolves.toBe(R1.id);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('a Rename taken back before any send: the other device\'s recipe is held, and applyHeld brings it in once nothing waits (second pass note)', async () => {
    const { repository, pulled } = await pulledOver();
    await repository.saveRecipe(renamed(R1, 'Renamed from a stale form'), { expected: R1 });
    await repository.saveRecipe(structuredClone(R1));
    expect(await repository.waitingCount()).toBe(0);
    expect(await repository.getRecipe(R1.id)).toEqual(R1);
    const out = await repository.applyHeld({ openPens: new Set() });
    expect(out.applied).toEqual([{ tbl: 'recipes', id: R1.id, recipeId: R1.id }]);
    expect(await repository.getRecipe(R1.id)).toEqual(pulled);
    const row = await metaRow('recipes', R1.id);
    expect(row).toMatchObject({ rev: 2, seq: 70, base: pulled });
    expect(row.incoming).toBeUndefined();
    expect(await repository.waitingCount()).toBe(0);
  });

  it("a Rename taken back before any send, the other device having changed both fields: the old name stands with the other's description, and it goes out as a clash", async () => {
    const { repository, pulled } = await pulledOver(described(renamed(R1, 'Named on another device'), 'Described on another device'));
    await repository.saveRecipe(renamed(R1, 'Renamed from a stale form'), { expected: R1 });
    const mine = await repository.getRecipe(R1.id);
    await repository.saveRecipe(renamed(mine, R1.name), { expected: mine });
    await repository.applyHeld({ openPens: new Set() });
    const body = renamed(pulled, R1.name);
    expect(await repository.getRecipe(R1.id)).toEqual(body);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 1, body }]);
  });

  it('the rev is never lowered below 0 when a second stale form meets a row the rule has already fired on (second pass note)', async () => {
    const repository = await joinedDevice();
    const older = renamed(R1, 'An older name');
    // The recipe equals its base at rev 1, and the form read something else: the rule fires, rev 1 to 0.
    await repository.saveRecipe(renamed(R1, 'Renamed from a stale form'), { expected: older });
    expect(await metaRow('recipes', R1.id)).toMatchObject({ rev: 0, base: older });
    // The maker takes the Rename back to what the row's base holds; a second stale form then meets a recipe equal to its base at rev 0.
    await repository.saveRecipe(structuredClone(older));
    await repository.saveRecipe(renamed(R1, 'Renamed from a second stale form'), { expected: renamed(R1, 'Yet another name') });
    const row = await metaRow('recipes', R1.id);
    expect(row.rev).toBe(0);
    expect(row.base).toEqual(renamed(R1, 'Yet another name'));
  });

  // 261220-pyf: a Rename form filled before a pull, saved after another tab's unsent Rename.
  it('bug-p17-stale-rename-over-own-unsent-save: a stale Rename over the other tab\'s unsent Rename keeps the other device\'s recipe as a copy', async () => {
    const { repository, pulled } = await pulledOver();
    await repository.saveRecipe(renamed(pulled, 'Renamed in the other tab'), { expected: pulled });
    const form = renamed(R1, 'Renamed from a stale form');
    await repository.saveRecipe(form, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 1, body: form }]);
    const row = await metaRow('recipes', R1.id);
    expect(row.incoming).toEqual({ rev: 2, seq: 70, body: pulled });
    expect(row.pulled).toBeUndefined();
    const [listed] = await repository.waitingChanges();
    const decided = decideChange({ change: { ...listed, size: JSON.stringify(listed.body).length }, current: { rev: 2, seq: 70, body: pulled }, links: {} });
    expect(decided.outcome).toBe('clash');
    expect(decided.body).toEqual(form);
    expect(decided.keep).toMatchObject({ why: 'clash', body: pulled });
  });

  it('bug-p17-stale-rename-over-own-unsent-save: guard, the base is this device\'s own sent save: the stale Rename leaves the row and goes out at the row\'s rev', async () => {
    const repository = await joinedDevice();
    const sent = renamed(R1, 'Sent from this device');
    await repository.saveRecipe(sent);
    await repository.applySent([change('recipes', sent, 'op')], [result('op', 'applied', 2, 60)], { openPens: new Set() });
    await repository.saveRecipe(renamed(R1, 'Unsent from the other tab'), { expected: sent });
    const row = await rawRead('syncMeta');
    await repository.saveRecipe(renamed(R1, 'Renamed from a stale form'), { expected: R1 });
    expect(await rawRead('syncMeta')).toEqual(row);
    expect((await metaRow('recipes', R1.id)).incoming).toBeUndefined();
    expect((await repository.waitingChanges())[0]).toMatchObject({ id: R1.id, baseRev: 2 });
  });

  it('bug-p17-stale-rename-over-own-unsent-save: guard, the form read the pulled recipe: the row is left and the Rename goes out at the row\'s rev', async () => {
    const { repository, pulled } = await pulledOver();
    await repository.saveRecipe(renamed(pulled, 'Renamed in the other tab'), { expected: pulled });
    const row = await rawRead('syncMeta');
    const form = renamed(pulled, 'Renamed from a form that read the pulled recipe');
    await repository.saveRecipe(form, { expected: pulled });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await rawRead('syncMeta')).toEqual(row);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 2, body: form }]);
  });

  it('bug-p17-stale-rename-over-own-unsent-save: the pulled mark is on a recipe a pull applied, and off a version and an own sent save', async () => {
    const { repository, pulled } = await pulledOver();
    expect((await metaRow('recipes', R1.id)).pulled).toBe(true);
    const mine = renamed(pulled, 'Mine');
    await repository.saveRecipe(mine, { expected: pulled });
    expect((await metaRow('recipes', R1.id)).pulled).toBe(true);
    await repository.applySent([change('recipes', mine, 'op')], [result('op', 'applied', 3, 80)], { openPens: new Set() });
    expect((await metaRow('recipes', R1.id)).pulled).toBeUndefined();

    await repository.applyPulled(page([record('versions', titled(V1, 'Retitled elsewhere'), 2, 90)]));
    expect((await metaRow('versions', V1.id)).pulled).toBeUndefined();
    expect((await metaRow('versions', V1.id)).rev).toBe(2);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Quick 261226-tio: a change pulled while Rename is open waits on the recipe's row. The Save lands it first, by
// the rule applyHeld uses, so the field the maker left alone is not sent back over it.
// ------------------------------------------------------------------------------------------------------------
describe('saveRecipe lands the change that waited behind its Rename', () => {
  const described = (recipe, description) => ({ ...structuredClone(recipe), description });
  const KEY = `recipes:${R1.id}`;
  // R1 as first copied, then `pulled` delivered at rev 2 while the Rename form's pen is open.
  async function held(pulled, repository = null) {
    const device = repository ?? (await joinedDevice());
    const out = await device.applyPulled(page([record('recipes', pulled, 2, 200)]), { openPens: new Set([KEY]) });
    expect(out.held).toHaveLength(1);
    return device;
  }
  const clashAtTheStore = async (repository, pulled) => {
    const [listed] = await repository.waitingChanges();
    const decided = decideChange({ change: { ...listed, size: JSON.stringify(listed.body).length }, current: { rev: 2, seq: 200, body: pulled }, links: {} });
    expect(decided.outcome).toBe('clash');
    expect(decided.keep).toMatchObject({ why: 'clash', body: pulled });
    return decided;
  };

  it('the other field: the record has both, the row takes the pulled recipe as its base, and the Save goes out at its rev', async () => {
    const pulled = described(R1, 'Their words');
    const repository = await held(pulled);
    await repository.saveRecipe(renamed(R1, 'Mine'), { expected: R1 });
    const both = renamed(pulled, 'Mine');
    expect(await repository.getRecipe(R1.id)).toEqual(both);
    const row = await metaRow('recipes', R1.id);
    expect(row).toMatchObject({ rev: 2, seq: 200, base: pulled, pulled: true });
    expect(row.incoming).toBeUndefined();
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 2, body: both }]);
    expect(await repository.heldBehindDrafts()).toEqual([]);
  });

  it("the same field: the form's name stands and it goes out as a clash, the pulled recipe held for the answer", async () => {
    const pulled = renamed(R1, 'Theirs');
    const repository = await held(pulled);
    const form = renamed(R1, 'Mine');
    await repository.saveRecipe(form, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 1, body: form }]);
    expect((await metaRow('recipes', R1.id)).incoming).toEqual({ rev: 2, seq: 200, body: pulled });
    await clashAtTheStore(repository, pulled);
  });

  it('they changed both and he changed the name: his name and their description, and it goes out as a clash', async () => {
    const pulled = described(renamed(R1, 'Theirs'), 'Their words');
    const repository = await held(pulled);
    await repository.saveRecipe(renamed(R1, 'Mine'), { expected: R1 });
    const next = renamed(pulled, 'Mine');
    expect(await repository.getRecipe(R1.id)).toEqual(next);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 1, body: next }]);
    expect((await metaRow('recipes', R1.id)).incoming).toEqual({ rev: 2, seq: 200, body: pulled });
    expect((await clashAtTheStore(repository, pulled)).body).toEqual(next);
  });

  it('changed and changed back: the Save goes out at the held rev, with nothing held', async () => {
    const repository = await held(described(R1, 'Their words'));
    await repository.applyPulled(page([record('recipes', structuredClone(R1), 3, 201)]), { openPens: new Set([KEY]) });
    expect((await metaRow('recipes', R1.id)).incoming).toMatchObject({ rev: 3 });
    const form = renamed(R1, 'Mine');
    await repository.saveRecipe(form, { expected: R1 });
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: R1.id, baseRev: 3, body: form }]);
    expect((await metaRow('recipes', R1.id)).incoming).toBeUndefined();
  });

  it('nothing changed in the form: the Save lands nothing, and applyHeld lands it as the form closes', async () => {
    const pulled = described(R1, 'Their words');
    const repository = await held(pulled);
    await repository.saveRecipe(structuredClone(R1), { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(R1);
    expect((await metaRow('recipes', R1.id)).incoming).toMatchObject({ rev: 2, body: pulled });
    const out = await repository.applyHeld({ openPens: new Set() });
    expect(out.applied).toEqual([{ tbl: 'recipes', id: R1.id, recipeId: R1.id }]);
    expect(await repository.getRecipe(R1.id)).toEqual(pulled);
  });

  // The record is the form's and it goes out at rev 1, so the store keeps the other device's recipe as a copy.
  const stillHeld = async (repository, recipe, form, pulled) => {
    expect(await repository.getRecipe(recipe.id)).toEqual(form);
    expect((await metaRow('recipes', recipe.id)).incoming).toMatchObject({ rev: 2, body: pulled });
    expect((await repository.waitingChanges()).filter((row) => row.tbl === 'recipes')).toEqual([{ tbl: 'recipes', id: recipe.id, baseRev: 1, body: form }]);
  };

  it("guard: another window's pen on the recipe, given as openPens, keeps the change held", async () => {
    const pulled = described(R1, 'Their words');
    const repository = await held(pulled);
    const form = renamed(R1, 'Mine');
    await repository.saveRecipe(form, { expected: R1, openPens: new Set([KEY]) });
    await stillHeld(repository, R1, form, pulled);
  });

  it('guard: a version held under its own open pen is still held after the Save, and its record is unchanged', async () => {
    const repository = await joinedDevice();
    const pens = new Set([KEY, `versions:${V1.id}`]);
    await repository.applyPulled(page([record('recipes', described(R1, 'Their words'), 2, 200), record('versions', titled(V1, 'From the store'), 2, 201)]), { openPens: pens });
    await repository.saveRecipe(renamed(R1, 'Mine'), { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(renamed(described(R1, 'Their words'), 'Mine'));
    expect(await repository.getVersion(V1.id)).toEqual(V1);
    expect(await metaRow('versions', V1.id)).toMatchObject({ rev: 1, incoming: { rev: 2 } });
  });

  it('guard: a kept Edit on the recipe keeps the change held', async () => {
    const repository = createRepository();
    const recipe = { id: 'r-first', name: 'First', description: '' };
    const version = { ...structuredClone(V3), id: 'v-first', recipeId: 'r-first', parentVersionId: null, sheetCode: 'ABCD-EFGH' };
    await repository.applyFirstCopy(copyOf({ recipes: [recipe], versions: [version], batches: [] }));
    await repository.saveDraft(fittingEdit(version, recipe));
    const pulled = described(recipe, 'Their words');
    await repository.applyPulled(page([record('recipes', pulled, 2, 210)]), { openPens: new Set() });
    const form = renamed(recipe, 'Mine');
    await repository.saveRecipe(form, { expected: recipe });
    await stillHeld(repository, recipe, form, pulled);
  });

  it('guard: a sent mark whose body, like the record, differs from the held recipe leaves the row exactly as it was', async () => {
    const repository = await held(described(R1, 'Their words'));
    await repository.markSent([change('recipes', renamed(R1, 'Sent'), 'op')]);
    const before = await metaRow('recipes', R1.id);
    const form = renamed(R1, 'Mine');
    await repository.saveRecipe(form, { expected: R1 });
    expect(await repository.getRecipe(R1.id)).toEqual(form);
    expect(await metaRow('recipes', R1.id)).toEqual(before);
  });

  it('a put that fails after the landing leaves the record and the row as they were', async () => {
    const repository = await held(described(R1, 'Their words'));
    const before = await metaRow('recipes', R1.id);
    const put = globalThis.IDBObjectStore.prototype.put;
    let recipePuts = 0;
    const spy = vi.spyOn(globalThis.IDBObjectStore.prototype, 'put').mockImplementation(function failSecond(...args) {
      if (this.name === 'recipes' && (recipePuts += 1) === 2) throw new Error('the disk is full');
      return put.apply(this, args);
    });
    try {
      await expect(repository.saveRecipe(renamed(R1, 'Mine'), { expected: R1 })).rejects.toThrow('the disk is full');
    } finally {
      spy.mockRestore();
    }
    expect(recipePuts).toBe(2);
    expect(await repository.getRecipe(R1.id)).toEqual(R1);
    expect(await metaRow('recipes', R1.id)).toEqual(before);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Quick 261218-ppi: the guard holds only the record a kept draft or an open pen edits (SYNC-06, WR-02). A pen or a
// draft names its record as `tbl:id`, the form of the syncMeta key; the keys below are written out as literals so the
// form is pinned here and not read back from the code under test.
// ------------------------------------------------------------------------------------------------------------
describe('the guard holds only the record a draft or pen edits (261218-ppi)', () => {
  const draftRow = (versionId, kind, extra = {}) => {
    const version = [V1, V2, V3].find((candidate) => candidate.id === versionId);
    const batch = [B1, B2, B3].find((candidate) => candidate.id === extra.amendingBatchId);
    if (version && (kind !== 'amend' || batch) && ['plan', 'record', 'amend'].includes(kind)) return fittingDraft(kind, version, batch);
    return { shapeVersion: 1, versionId, kind, payload: {}, amendingBatchId: null, updatedAt: '2026-12-16T09:00:00.000Z', ...extra };
  };
  const withId = (body, id) => ({ ...structuredClone(body), id });
  const ids = (list) => list.map((entry) => `${entry.tbl}:${entry.id}`).sort();
  const NEW_V2_BATCH = withId(B2, 'b-new-on-v2');
  const NEW_V1_BATCH = withId(B1, 'b-new-on-v1');
  const NEW_V3_BATCH = withId(B3, 'b-new-on-v3');

  async function pullOnV2(repository, options) {
    return repository.applyPulled(
      page([
        record('batches', NEW_V2_BATCH, 1, 300),
        record('recipes', renamed(R1, 'Renamed elsewhere'), 2, 301),
        record('versions', titled(V2, 'Retitled elsewhere'), 2, 302),
      ]),
      options,
    );
  }

  it('a kept plan draft holds its version only: a new batch of it and a rename of its recipe land at once, and applyHeld lands the version once the draft is gone', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'plan'));
    const out = await pullOnV2(repository, { openPens: new Set() });
    expect(ids(out.applied)).toEqual([`batches:${NEW_V2_BATCH.id}`, `recipes:${R1.id}`]);
    expect(ids(out.held)).toEqual([`versions:${V2.id}`]);
    expect(await repository.getBatch(NEW_V2_BATCH.id)).toEqual(NEW_V2_BATCH);
    expect((await repository.getRecipe(R1.id)).name).toBe('Renamed elsewhere');
    expect((await repository.getVersion(V2.id)).sheetTitle).toBe(V2.sheetTitle);
    expect((await metaRow('versions', V2.id)).incoming).toMatchObject({ rev: 2, seq: 302 });
    expect(await repository.applyHeld({ openPens: new Set() })).toEqual({ applied: [] });
    await repository.deleteDraft(V2.id, 'plan');
    const landed = await repository.applyHeld({ openPens: new Set() });
    expect(ids(landed.applied)).toEqual([`versions:${V2.id}`]);
    expect((await repository.getVersion(V2.id)).sheetTitle).toBe('Retitled elsewhere');
  });

  it('an open pen given as versions:<id> holds the same one record, and applyHeld lands it once the pen is gone', async () => {
    const repository = await joinedDevice();
    const out = await pullOnV2(repository, { openPens: new Set([`versions:${V2.id}`]) });
    expect(ids(out.applied)).toEqual([`batches:${NEW_V2_BATCH.id}`, `recipes:${R1.id}`]);
    expect(ids(out.held)).toEqual([`versions:${V2.id}`]);
    expect(await repository.applyHeld({ openPens: new Set([`versions:${V2.id}`]) })).toEqual({ applied: [] });
    const landed = await repository.applyHeld({ openPens: new Set() });
    expect(ids(landed.applied)).toEqual([`versions:${V2.id}`]);
    expect((await repository.getVersion(V2.id)).sheetTitle).toBe('Retitled elsewhere');
  });

  it('a kept record draft guards its version only', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'record'));
    const out = await pullOnV2(repository, { openPens: new Set() });
    expect(ids(out.applied)).toEqual([`batches:${NEW_V2_BATCH.id}`, `recipes:${R1.id}`]);
    expect(ids(out.held)).toEqual([`versions:${V2.id}`]);
  });

  describe('an amend', () => {
    async function withSecondBatch() {
      const repository = await joinedDevice();
      const second = withId(B1, 'b-second-on-v1');
      await repository.applyPulled(page([record('batches', second, 1, 310)]), { openPens: new Set() });
      expect(await repository.getBatch(second.id)).toEqual(second);
      return { repository, second };
    }
    const pullOnV1 = (repository, second, options) =>
      repository.applyPulled(
        page([
          record('batches', tasted(B1, 'Their tasting of the amended batch'), 2, 311),
          record('batches', tasted(second, 'Their tasting of the other batch'), 2, 312),
          record('batches', NEW_V1_BATCH, 1, 313),
          record('versions', titled(V1, 'Retitled elsewhere'), 2, 314),
          record('recipes', renamed(R1, 'Renamed elsewhere'), 2, 315),
        ]),
        options,
      );

    it('a kept amend draft holds the batch it amends only', async () => {
      const { repository, second } = await withSecondBatch();
      await repository.saveDraft(draftRow(V1.id, 'amend', { amendingBatchId: B1.id }));
      const out = await pullOnV1(repository, second, { openPens: new Set() });
      expect(ids(out.held)).toEqual([`batches:${B1.id}`]);
      expect(ids(out.applied)).toEqual([`batches:${NEW_V1_BATCH.id}`, `batches:${second.id}`, `recipes:${R1.id}`, `versions:${V1.id}`].sort());
      expect((await repository.getBatch(B1.id)).tasting.note).toBe(B1.tasting.note);
      expect((await repository.getVersion(V1.id)).sheetTitle).toBe('Retitled elsewhere');
    });

    it('an amend pen given as batches:<id> holds the same batch only', async () => {
      const { repository, second } = await withSecondBatch();
      const out = await pullOnV1(repository, second, { openPens: new Set([`batches:${B1.id}`]) });
      expect(ids(out.held)).toEqual([`batches:${B1.id}`]);
      expect(ids(out.applied)).toEqual([`batches:${NEW_V1_BATCH.id}`, `batches:${second.id}`, `recipes:${R1.id}`, `versions:${V1.id}`].sort());
    });
  });

  describe('an edit of a first version', () => {
    // A kept edit holds only while it fits, and a version with a batch can no longer be edited: pineapple's batch is left
    // out of the first copy (261224-r76).
    const editedDevice = async () => {
      const repository = createRepository();
      await repository.applyFirstCopy(copyOf({ ...COPY, batches: [B1, B2] }));
      expect(await repository.saveDraft(fittingEdit(V3, R2))).toBe(true);
      return repository;
    };
    const pullOnV3 = (repository, options) =>
      repository.applyPulled(
        page([
          record('versions', titled(V3, 'Retitled elsewhere'), 2, 320),
          record('recipes', renamed(R2, 'Renamed elsewhere'), 2, 321),
          record('batches', tasted(B3, 'Their tasting'), 2, 322),
          record('batches', NEW_V3_BATCH, 1, 323),
        ]),
        options,
      );

    it('a kept edit draft holds the version and its recipe, and lets a batch and a new batch in', async () => {
      const repository = await editedDevice();
      const out = await pullOnV3(repository, { openPens: new Set() });
      expect(ids(out.held)).toEqual([`recipes:${R2.id}`, `versions:${V3.id}`]);
      expect(ids(out.applied)).toEqual([`batches:${B3.id}`, `batches:${NEW_V3_BATCH.id}`].sort());
    });

    it('the edit route registering versions:<id> and recipes:<id> holds the same two records', async () => {
      const repository = await joinedDevice();
      const out = await pullOnV3(repository, { openPens: new Set([`versions:${V3.id}`, `recipes:${R2.id}`]) });
      expect(ids(out.held)).toEqual([`recipes:${R2.id}`, `versions:${V3.id}`]);
      expect(ids(out.applied)).toEqual([`batches:${B3.id}`, `batches:${NEW_V3_BATCH.id}`].sort());
    });
  });

  it('an open Rename form given as recipes:<id> holds the recipe only', async () => {
    const repository = await joinedDevice();
    const out = await repository.applyPulled(
      page([
        record('recipes', renamed(R1, 'Renamed elsewhere'), 2, 330),
        record('versions', titled(V1, 'Retitled elsewhere'), 2, 331),
        record('batches', tasted(B1, 'Their tasting'), 2, 332),
      ]),
      { openPens: new Set([`recipes:${R1.id}`]) },
    );
    expect(ids(out.held)).toEqual([`recipes:${R1.id}`]);
    expect(ids(out.applied)).toEqual([`batches:${B1.id}`, `versions:${V1.id}`]);
  });

  it('a kept create draft holds nothing', async () => {
    const repository = await joinedDevice();
    expect(await repository.saveDraft(draftRow('v-being-created', 'create'))).toBe(true);
    const out = await repository.applyPulled(
      page([
        record('recipes', renamed(R1, 'Renamed elsewhere'), 2, 340),
        record('versions', titled(V1, 'Retitled elsewhere'), 2, 341),
        record('batches', tasted(B1, 'Their tasting'), 2, 342),
      ]),
      { openPens: new Set() },
    );
    expect(out.held).toEqual([]);
    expect(ids(out.applied)).toEqual([`batches:${B1.id}`, `recipes:${R1.id}`, `versions:${V1.id}`]);
  });

  it('a draft row of an unknown kind guards its version as before; an amend row whose amendingBatchId is not a string cannot fit, so it guards nothing (261224-gjd)', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V3.id, 'mystery'));
    const unknown = await repository.applyPulled(page([record('versions', titled(V3, 'Retitled elsewhere'), 2, 350)]), { openPens: new Set() });
    expect(ids(unknown.held)).toEqual([`versions:${V3.id}`]);

    await repository.deleteDraft(V3.id, 'plan');
    await repository.saveDraft(draftRow(V2.id, 'amend', { amendingBatchId: null }));
    const noBatch = await repository.applyPulled(page([record('versions', titled(V2, 'Retitled elsewhere'), 2, 351)]), { openPens: new Set() });
    expect(noBatch.held).toEqual([]);
    expect(ids(noBatch.applied)).toEqual([`versions:${V2.id}`]);
  });

  describe('applySent holds a store answer under the same keys', () => {
    async function mergedBatch() {
      const repository = await joinedDevice();
      const mine = churned(B1, 'my churn note');
      const merged = { ...mine, tasting: tasted(B1, 'their tasting').tasting };
      await repository.saveBatch(mine);
      const send = (openPens) => repository.applySent([change('batches', mine, 'op')], [result('op', 'merged', 2, 56, merged)], { openPens });
      return { repository, merged, send };
    }
    async function lateVersion() {
      const repository = await joinedDevice();
      const edited = titled(V1, 'My late edit');
      const storeBody = titled(V1, 'The store version');
      await repository.saveVersion(edited);
      const send = (openPens) => repository.applySent([change('versions', edited, 'op')], [result('op', 'late', 1, 57, storeBody)], { openPens });
      return { repository, send };
    }

    it('a merged answer for a batch is held under batches:<id>, and applied under versions:<its version>', async () => {
      const held = await mergedBatch();
      const out = await held.send(new Set([`batches:${B1.id}`]));
      expect(out.held).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
      expect(out.applied).toEqual([]);
      const open = await mergedBatch();
      const applied = await open.send(new Set([`versions:${V1.id}`]));
      expect(applied.held).toEqual([]);
      expect(applied.applied).toEqual([{ tbl: 'batches', id: B1.id, recipeId: R1.id }]);
      expect(await open.repository.getBatch(B1.id)).toEqual(open.merged);
    });

    it('a merged answer for a batch is applied with a kept plan draft on its version and no pen', async () => {
      const { repository, merged, send } = await mergedBatch();
      await repository.saveDraft(draftRow(V1.id, 'plan'));
      const out = await send(new Set());
      expect(out.held).toEqual([]);
      expect(await repository.getBatch(B1.id)).toEqual(merged);
    });

    it('a late answer for a version is held under versions:<id>, and applied under recipes:<its recipe>', async () => {
      const held = await lateVersion();
      const out = await held.send(new Set([`versions:${V1.id}`]));
      expect(out.held).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
      const open = await lateVersion();
      const applied = await open.send(new Set([`recipes:${R1.id}`]));
      expect(applied.held).toEqual([]);
      expect(applied.applied).toEqual([{ tbl: 'versions', id: V1.id, recipeId: R1.id }]);
    });
  });
});

// ------------------------------------------------------------------------------------------------------------
// Quick 261218-t4l: the records a draft or an open pen holds back, listed for the bar and This device (SYNC-05,
// SYNC-06; sketch 021 decisions 19 to 22). Keys are written out as literals: the form `tbl:id` is pinned here.
// ------------------------------------------------------------------------------------------------------------
describe('heldBehindDrafts, the records a draft or pen holds back (261218-t4l)', () => {
  const draftRow = (versionId, kind, extra = {}) => {
    const version = [V1, V2, V3].find((candidate) => candidate.id === versionId);
    const batch = [B1, B2, B3].find((candidate) => candidate.id === extra.amendingBatchId);
    if (version && (kind !== 'amend' || batch) && ['plan', 'record', 'amend'].includes(kind)) return fittingDraft(kind, version, batch);
    return { shapeVersion: 1, versionId, kind, payload: {}, amendingBatchId: null, updatedAt: '2026-12-16T09:00:00.000Z', ...extra };
  };
  const none = new Set();
  const pull = (repository, items, openPens = none) => repository.applyPulled(page(items), { openPens });
  const keys = (list) => list.map((entry) => entry.key);

  it('a kept plan draft holds its version: one entry with the holder, the names and the route', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'plan'));
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 300)]);
    const held = await repository.heldBehindDrafts({ openPens: none });
    expect(held).toHaveLength(1);
    expect(held[0]).toMatchObject({
      key: `versions:${V2.id}`,
      tbl: 'versions',
      id: V2.id,
      holder: { kind: 'plan', versionId: V2.id, amendingBatchId: null },
      recipeName: R1.name,
      ordinal: 2,
      route: { recipeId: R1.id, versionId: V2.id, batchId: null },
    });
  });

  it('a kept record draft gives holder kind record', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'record'));
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 300)]);
    const held = await repository.heldBehindDrafts({ openPens: none });
    expect(held.map((entry) => entry.holder.kind)).toEqual(['record']);
  });

  it('a kept amend draft holds its batch, with the churn date and the batch in the route', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V1.id, 'amend', { amendingBatchId: B1.id }));
    await pull(repository, [record('batches', tasted(B1, 'Tasted elsewhere'), 2, 300)]);
    const held = await repository.heldBehindDrafts({ openPens: none });
    expect(held).toHaveLength(1);
    expect(held[0]).toMatchObject({
      key: `batches:${B1.id}`,
      holder: { kind: 'amend', versionId: V1.id, amendingBatchId: B1.id },
      churnDate: B1.churn.churnDate,
      route: { recipeId: R1.id, versionId: V1.id, batchId: B1.id },
    });
  });

  it('a kept edit draft holds its version and its recipe, version first, whatever their seqs', async () => {
    const repository = createRepository();
    await repository.applyFirstCopy(copyOf({ ...COPY, batches: [B1, B2] }));
    await repository.saveDraft(fittingEdit(V3, R2));
    await pull(repository, [record('recipes', renamed(R2, 'Renamed elsewhere'), 2, 299), record('versions', titled(V3, 'Retitled elsewhere'), 2, 300)]);
    const held = await repository.heldBehindDrafts({ openPens: none });
    expect(keys(held)).toEqual([`versions:${V3.id}`, `recipes:${R2.id}`]);
    for (const entry of held) expect(entry.holder).toEqual({ kind: 'edit', versionId: V3.id, amendingBatchId: null });
    expect(held[1].recipeName).toBe(R2.name);
  });

  it('an open pen with no draft holds its record; the same read with no pen answers nothing', async () => {
    const repository = await joinedDevice();
    const pens = new Set([`versions:${V2.id}`]);
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 300)], pens);
    const held = await repository.heldBehindDrafts({ openPens: pens });
    expect(held).toHaveLength(1);
    expect(held[0].holder).toEqual({ kind: 'pen', versionId: null, amendingBatchId: null });
    expect(await repository.heldBehindDrafts({ openPens: none })).toEqual([]);
    expect((await metaRow('versions', V2.id)).incoming).toBeDefined();
  });

  it('an open Rename form holds its recipe as a pen', async () => {
    const repository = await joinedDevice();
    const pens = new Set([`recipes:${R1.id}`]);
    await pull(repository, [record('recipes', renamed(R1, 'Renamed elsewhere'), 2, 300)], pens);
    const held = await repository.heldBehindDrafts({ openPens: pens });
    expect(held).toHaveLength(1);
    expect(held[0]).toMatchObject({ key: `recipes:${R1.id}`, holder: { kind: 'pen' }, recipeName: R1.name });
  });

  it('reads the open pens as applyHeld does: a function is called at the decision', async () => {
    const repository = await joinedDevice();
    const pens = new Set([`versions:${V2.id}`]);
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 300)], pens);
    expect(await repository.heldBehindDrafts({ openPens: () => [...pens] })).toHaveLength(1);
    pens.clear();
    expect(await repository.heldBehindDrafts({ openPens: () => [...pens] })).toEqual([]);
  });

  it('a change held for this device\'s own waiting change is not counted', async () => {
    const repository = await joinedDevice();
    await repository.saveVersion(titled(V2, 'Mine'));
    await pull(repository, [record('versions', titled(V2, 'Another title'), 2, 300)]);
    expect((await metaRow('versions', V2.id)).incoming).toBeDefined();
    expect(await repository.heldBehindDrafts({ openPens: none })).toEqual([]);
  });

  it('a version held for this device\'s own waiting batch is not counted', async () => {
    const repository = await joinedDevice();
    await repository.saveBatch({ ...structuredClone(B3), id: 'b-new-on-v3' });
    await pull(repository, [record('versions', titled(V3, 'Retitled elsewhere'), 2, 300)]);
    expect((await metaRow('versions', V3.id)).incoming).toBeDefined();
    expect(await repository.heldBehindDrafts({ openPens: none })).toEqual([]);
  });

  it('a record changed several times is one entry', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'plan'));
    await pull(repository, [record('versions', titled(V2, 'First change'), 2, 300)]);
    await pull(repository, [record('versions', titled(V2, 'Second change'), 3, 310)]);
    expect(keys(await repository.heldBehindDrafts({ openPens: none }))).toEqual([`versions:${V2.id}`]);
  });

  it('the store\'s answer held under a guard counts', async () => {
    const repository = await joinedDevice();
    const edited = titled(V1, 'My late edit');
    const storeBody = titled(V1, 'The store version');
    await repository.saveVersion(edited);
    const pens = new Set([`versions:${V1.id}`]);
    const out = await repository.applySent([change('versions', edited, 'op')], [result('op', 'late', 1, 57, storeBody)], { openPens: pens });
    expect(out.held).toHaveLength(1);
    expect((await metaRow('versions', V1.id)).incoming).toMatchObject({ answer: true });
    expect(keys(await repository.heldBehindDrafts({ openPens: pens }))).toEqual([`versions:${V1.id}`]);
  });

  it('a guard hold whose body equals the device\'s record is not counted', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'plan'));
    await pull(repository, [record('versions', structuredClone(V2), 2, 300)]);
    expect((await metaRow('versions', V2.id)).incoming).toBeDefined();
    expect(await repository.heldBehindDrafts({ openPens: none })).toEqual([]);
  });

  it('orders the entries by the held change\'s seq across holders', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V1.id, 'amend', { amendingBatchId: B1.id }));
    await repository.saveDraft(draftRow(V2.id, 'plan'));
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 305), record('batches', tasted(B1, 'Tasted elsewhere'), 2, 300)]);
    expect(keys(await repository.heldBehindDrafts({ openPens: none }))).toEqual([`batches:${B1.id}`, `versions:${V2.id}`]);
  });

  it('writes nothing', async () => {
    const repository = await joinedDevice();
    await repository.saveDraft(draftRow(V2.id, 'plan'));
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 300)]);
    const before = JSON.stringify(await rawRead('syncMeta'));
    await repository.heldBehindDrafts({ openPens: none });
    expect(JSON.stringify(await rawRead('syncMeta'))).toBe(before);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Quick 261224-gjd (TR_Draft, Notes): a kept pen draft that no longer fits can only be read, so it holds back no
// change from another device. One that fits holds what it held before.
// ------------------------------------------------------------------------------------------------------------
describe('a draft that no longer fits holds nothing back (261224-gjd)', () => {
  const none = new Set();
  const pull = (repository, items, openPens = none) => repository.applyPulled(page(items), { openPens });
  const held = (repository) => repository.heldBehindDrafts({ openPens: none });
  const withId = (body, id) => ({ ...structuredClone(body), id });
  const changedRow = V2.rows[0].id;

  async function device() {
    const repository = await joinedDevice();
    await repository.seedTableIfEmpty('scales', structuredClone(SEED_CATALOG.scales));
    await repository.seedTableIfEmpty('problems', structuredClone(SEED_CATALOG.problems));
    return repository;
  }
  const withPayload = (draft, change) => {
    const out = structuredClone(draft);
    change(out.payload, out);
    return out;
  };

  it.each([
    ['plan, a row lost', () => withPayload(fittingDraft('plan', V2), (p) => delete p.rows[changedRow])],
    ['plan, a damaged payload', () => ({ ...fittingDraft('plan', V2), payload: null })],
    ['plan, steps that are no list', () => withPayload(fittingDraft('plan', V2), (p) => { p.method = 7; })],
    ['record, a row lost', () => withPayload(fittingDraft('record', V2), (p) => { p.asMade = { 'row-gone': ['1'] }; })],
    ['record, a problem nobody knows', () => withPayload(fittingDraft('record', V2), (p) => { p.defects = ['Zing']; })],
    ['record, a later build\'s field', () => withPayload(fittingDraft('record', V2), (p) => { p.later = 'x'; })],
    ['amend, a row lost', () => withPayload(fittingDraft('amend', V1, B1), (p) => { p.asMade = { 'row-gone': ['1'] }; })],
    ['amend, a damaged baseline', () => ({ ...fittingDraft('amend', V1, B1), amendBaseline: 'x' })],
    ['amend, another version\'s batch', () => ({ ...fittingDraft('amend', V1, B1), amendingBatchId: B2.id })],
  ])('%s: the version and the batch land, and nothing is listed', async (_name, make) => {
    const repository = await device();
    const draft = make();
    await repository.saveDraft(draft);
    const version = [V1, V2].find((v) => v.id === draft.versionId);
    const items = [record('versions', titled(version, 'Retitled elsewhere'), 2, 300)];
    if (draft.kind === 'amend') items.push(record('batches', tasted([B1, B2].find((b) => b.id === draft.amendingBatchId), 'Tasted elsewhere'), 2, 301));
    const out = await pull(repository, items);
    expect(out.held).toEqual([]);
    expect((await repository.getVersion(version.id)).sheetTitle).toBe('Retitled elsewhere');
    expect(await held(repository)).toEqual([]);
    expect(await repository.getDraft(version.id)).toEqual(draft);
  });

  it('a kept correction whose batch is not here holds nothing: the batch arrives', async () => {
    const repository = await device();
    const missing = withId(B1, 'b-not-here-yet');
    await repository.saveDraft({ ...fittingDraft('amend', V1, B1), amendingBatchId: missing.id });
    const out = await pull(repository, [record('batches', missing, 1, 300)]);
    expect(out.held).toEqual([]);
    expect(await repository.getBatch(missing.id)).toEqual(missing);
    expect(await held(repository)).toEqual([]);
  });

  it.each([
    ['plan', () => fittingDraft('plan', V2), () => `versions:${V2.id}`],
    ['record', () => fittingDraft('record', V2), () => `versions:${V2.id}`],
    [
      'record that names a core problem from the store\'s table',
      () => withPayload(fittingDraft('record', V2), (p) => { p.defects = [SEED_CATALOG.problems[0].name]; p.marks = { [SEED_CATALOG.scales.find((s) => s.group === 'core').key]: 2 }; }),
      () => `versions:${V2.id}`,
    ],
    ['amend', () => fittingDraft('amend', V1, B1), () => `batches:${B1.id}`],
  ])('guard: a fitting %s draft holds as it did', async (_name, make, key) => {
    const repository = await device();
    const draft = make();
    await repository.saveDraft(draft);
    const version = [V1, V2].find((v) => v.id === draft.versionId);
    const item = draft.kind === 'amend' ? record('batches', tasted(B1, 'Tasted elsewhere'), 2, 300) : record('versions', titled(version, 'Retitled elsewhere'), 2, 300);
    const out = await pull(repository, [item]);
    expect(out.held).toHaveLength(1);
    expect((await held(repository)).map((entry) => entry.key)).toEqual([key()]);
  });

  it('a draft judged again at each call: a held change lands once the draft has stopped fitting', async () => {
    const repository = await device();
    const draft = fittingDraft('plan', V2);
    await repository.saveDraft(draft);
    await pull(repository, [record('versions', titled(V2, 'Retitled elsewhere'), 2, 300)]);
    expect(await held(repository)).toHaveLength(1);
    await repository.saveDraft(withPayload(draft, (p) => delete p.rows[changedRow]));
    expect(await held(repository)).toEqual([]);
    expect((await repository.applyHeld({ openPens: none })).applied.map((entry) => entry.id)).toEqual([V2.id]);
  });

  it('guard: an open pen holds as before, fitting or not; a damaged edit holds nothing', async () => {
    const repository = await device();
    await repository.saveDraft({ shapeVersion: 1, versionId: V3.id, kind: 'edit', payload: { damaged: true }, updatedAt: '2026-12-16T09:00:00.000Z' });
    await repository.saveDraft(withPayload(fittingDraft('plan', V2), (p) => delete p.rows[changedRow]));
    const out = await pull(
      repository,
      [record('versions', titled(V3, 'Retitled elsewhere'), 2, 300), record('versions', titled(V2, 'Retitled elsewhere'), 2, 301)],
      new Set([`versions:${V2.id}`]),
    );
    expect(out.held.map((entry) => entry.id)).toEqual([V2.id]);
    expect((await repository.getVersion(V3.id)).sheetTitle).toBe('Retitled elsewhere');
  });
});

describe('a kept Edit that no longer fits holds nothing back (261224-r76)', () => {
  const none = new Set();
  const FIRST = { ...structuredClone(V3), id: 'v-first', recipeId: 'r-first', parentVersionId: null, sheetCode: 'ABCD-EFGH' };
  const RECIPE = { id: 'r-first', name: 'First', description: '' };
  const BATCH = { ...structuredClone(B3), id: 'b-first', versionId: 'v-first' };
  const CHILD = { ...structuredClone(FIRST), id: 'v-second', sheetCode: 'ABCD-EFGJ', parentVersionId: 'v-first', parentVersionLabel: FIRST.versionLabel };
  async function device() {
    const repository = createRepository();
    await repository.applyFirstCopy(copyOf({ recipes: [RECIPE], versions: [FIRST], batches: [] }));
    return repository;
  }
  const theirs = () => [record('versions', titled(FIRST, 'Theirs'), 2, 300), record('recipes', renamed(RECIPE, 'Theirs'), 2, 301)];

  it('guard: one that fits holds both, and lets go once a batch has come in', async () => {
    const repository = await device();
    const draft = fittingEdit(FIRST, RECIPE, [], { description: 'typed' });
    await repository.saveDraft(draft);
    const out = await repository.applyPulled(page([...theirs(), record('batches', BATCH, 1, 302)]), { openPens: none });
    expect(out.held.map((entry) => entry.id).sort()).toEqual(['r-first', 'v-first']);
    expect(await repository.getBatch('b-first')).toEqual(BATCH);
    expect(await repository.heldBehindDrafts({ openPens: none })).toEqual([]);
    await repository.applyHeld({ openPens: none });
    expect((await repository.getVersion('v-first')).sheetTitle).toBe('Theirs');
    expect((await repository.getRecipe('r-first')).name).toBe('Theirs');
    expect(await repository.getDraft('v-first')).toEqual(draft);
  });

  it.each([
    ['a later version', (d) => d, async (r) => r.applyPulled(page([record('versions', CHILD, 1, 299)]), { openPens: none })],
    ['damaged', (d) => ({ ...d, payload: { damaged: true } }), async () => {}],
    ['another base', (d) => ({ ...d, baseFingerprint: 'x', baseVersion: 'y' }), async () => {}],
  ])('%s: both land, nothing is listed, and the record is untouched', async (_name, make, before) => {
    const repository = await device();
    const draft = make(fittingEdit(FIRST, RECIPE));
    await repository.saveDraft(draft);
    await before(repository);
    const out = await repository.applyPulled(page(theirs()), { openPens: none });
    expect(out.held).toEqual([]);
    expect((await repository.getVersion('v-first')).sheetTitle).toBe('Theirs');
    expect((await repository.getRecipe('r-first')).name).toBe('Theirs');
    expect(await repository.heldBehindDrafts({ openPens: none })).toEqual([]);
    expect(await repository.getDraft('v-first')).toEqual(draft);
  });
});
