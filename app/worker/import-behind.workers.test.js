// 261225-041 (Mark, 2026-12-24): a device that is behind imports an older file. Each device is the app's own store,
// sync engine and client, against the real Worker code and a local D1, in workerd. The store answers a send it has seen
// before from its log, so the file holds a middle state of each record.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it, vi } from 'vitest';
import { handleApi } from './api.js';
import { DATA_VERSION } from './dataVersion.js';
import { createRepository } from '../src/store/repository.js';
import { seedIfEmpty } from '../src/store/seed.js';
import { exportStore, importStore } from '../src/store/transfer.js';
import { seedRecipeGroups } from '../src/data/seed-recipes.js';
import { codeFromVersionId } from '../src/domain/sheetCode.js';
import { sameRecord } from '../src/domain/canonical.js';
import { buildDraftRecord } from '../src/domain/draft.js';
import { createClient } from '../src/central/client.js';
import { runFirstCopy } from '../src/central/firstCopy.js';
import { createSync } from '../src/central/sync.js';

vi.setConfig({ testTimeout: 30000 });

const ISSUER = 'https://team.example.test';
const AUDIENCE = 'a'.repeat(64);
const { publicKey, privateKey } = await generateKeyPair('RS256');
const KEYS = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256', use: 'sig' }] });
const OPTIONS = { keys: KEYS, issuer: ISSUER, audience: AUDIENCE, dataVersion: DATA_VERSION };
let maker = 0;
const newMaker = () => `trial-${(maker += 1)}@sprinkles.test`;
const central = (email) => async (path, init = {}) => {
  const token = await new SignJWT({ email }).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setIssuer(ISSUER).setAudience(AUDIENCE).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const headers = new Headers(init.headers);
  headers.set('cf-access-jwt-assertion', token);
  return handleApi(new Request(`https://x.test${path}`, { method: init.method, body: init.body, headers }), { DB: env.DB }, OPTIONS);
};
const locks = () => ({ request: async (_n, _o, call) => call({}) });

async function device(store) {
  globalThis.indexedDB = new IDBFactory();
  const factory = globalThis.indexedDB;
  const repository = createRepository();
  await seedIfEmpty(repository);
  const link = { down: false, before: null, after: null };
  const client = createClient({
    transport: async (path, init) => {
      if (link.down) throw new TypeError('offline');
      if (init?.method === 'POST' && link.before) { const run = link.before; link.before = null; await run(); }
      const answer = await store(path, init);
      if (init?.method === 'POST' && link.lose) { link.lose = false; link.down = true; throw new TypeError('lost'); }
      return answer;
    },
  });
  expect(await runFirstCopy({ repository, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  const pens = new Set();
  const engine = createSync({ repository, client, sleep: async () => {}, locks: locks(), channel: null, openPens: () => [...pens], tabPens: () => [...pens] });
  expect((await engine.run()).end).toBe('ok');
  const second = () => { globalThis.indexedDB = factory; return createRepository(); };
  return { repository, engine, link, pens, second };
}
const bodies = async (d) => {
  const file = await d.repository.exportAll();
  return new Map(['recipes', 'versions', 'batches'].flatMap((tbl) => file[tbl].map((body) => [`${tbl}:${body.id}`, body])));
};
async function settle(...devices) {
  for (let i = 0; i < 4; i += 1) for (const d of devices) expect((await d.engine.run()).end).toBe('ok');
}
async function held(store) {
  const page = await (await store('/api/changes?after=0&limit=100', { headers: { 'x-sprinkles-data-version': String(DATA_VERSION) } })).json();
  return { records: new Map(page.items.filter((i) => i.kind === 'record').map((i) => [`${i.tbl}:${i.id}`, JSON.parse(i.body)])), kept: page.items.filter((i) => i.kind === 'kept').map((i) => `${i.why}:${i.tbl}:${i.id}`) };
}
async function same(store, ...devices) {
  const at = await held(store);
  const read = await Promise.all(devices.map(bodies));
  for (const got of read) for (const [key, body] of at.records) expect(sameRecord(got.get(key), body), key).toBe(true);
  for (const d of devices) expect(await d.repository.waitingCount()).toBe(0);
  return at;
}
const group = (id) => structuredClone(seedRecipeGroups.find((g) => g.recipe.id === id));
const std = group('standard-base');
const V2 = std.versions[1];
const BATCH = group('coconut').batches[0];
const R = { id: 'new-r', name: 'From A', description: 'first' };
const childOf = (id, parent) => ver(id, { parentVersionId: parent, parentVersionLabel: 'Other', versionLabel: 'Mine' });
const tasted = (batch, note) => ({ ...batch, tasting: { ...structuredClone(BATCH.tasting), note } });
const ver = (id, more = {}) => ({ ...structuredClone(V2), id, recipeId: R.id, parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: codeFromVersionId(id), ...more });
const bat = (id, versionId, note = 'first') => ({ ...structuredClone(BATCH), id, versionId, churn: { ...structuredClone(BATCH.churn), nextTimeNote: note } });
const file = (d) => exportStore(d.repository).then((f) => JSON.parse(JSON.stringify(f)));

async function start() {
  const store = central(newMaker());
  const a = await device(store);
  const b = await device(store);
  await a.repository.createRecipeWithVersion({ recipe: R, version: ver('new-v1') });
  await a.repository.createVersion(ver('new-v2', { versionLabel: 'Other' }));
  await a.repository.saveBatch(bat('new-b1', 'new-v1'));
  await a.engine.run();
  // The file holds a middle state: the first state's send is in the store's log, and a repeat of it is answered from there.
  await a.repository.saveRecipe({ ...R, name: 'From A', description: 'middle' });
  await a.repository.saveVersion(ver('new-v2', { versionLabel: 'Other', sheetTitle: 'Middle' }));
  await a.repository.saveBatch(bat('new-b1', 'new-v1', 'middle'));
  await a.engine.run();
  const old = await file(a);
  await a.repository.saveRecipe({ ...R, name: 'Newest name' });
  await a.repository.saveVersion(ver('new-v2', { versionLabel: 'Other', sheetTitle: 'Newest version' }));
  await a.repository.saveBatch(bat('new-b1', 'new-v1', 'newest note'));
  await a.engine.run();
  return { store, a, b, old };
}
const expectNewest = (at) => {
  expect(at.records.get('recipes:new-r').name).toBe('Newest name');
  expect(at.records.get('versions:new-v2').sheetTitle).toBe('Newest version');
  expect(at.records.get('batches:new-b1').churn.nextTimeNote).toBe('newest note');
};

describe('a device that is behind imports an older file', () => {
  it('1 the newer records of the central store stand on every device, with no copy', async () => {
    const { store, a, b, old } = await start();
    // A batch no other device has, made from the older new-v2.
    old.batches.push(bat('late-b', 'new-v2'));
    b.link.down = true;
    expect((await importStore(b.repository, old)).ok).toBe(true);
    expect((await b.repository.getRecipe(R.id)).name).toBe('From A');
    // Sent nothing yet: a second import is refused.
    expect((await importStore(b.repository, old)).inTheWay).toBe(true);
    b.link.down = false;
    await settle(b, a);
    const at = await same(store, a, b);
    expectNewest(at);
    expect(at.records.has('batches:late-b')).toBe(true);
    expect(at.kept).toEqual([]);
  });
  it('2 the same with a form open on an imported version until after the run', async () => {
    const { store, a, b, old } = await start();
    await importStore(b.repository, old);
    b.pens.add('versions:new-v2');
    await b.engine.run();
    expect((await held(store)).records.get('versions:new-v2').sheetTitle).toBe('Newest version');
    expect(await b.repository.waitingCount()).toBe(0);
    b.pens.clear();
    await b.engine.applyHeld();
    await settle(b, a);
    const at = await same(store, a, b);
    expectNewest(at);
    expect(at.kept).toEqual([]);
  });
  it('3 a batch of the file does not set a version back that another device changed meanwhile', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.batches.push(bat('late-b', V2.id));
    await a.repository.saveVersion({ ...structuredClone(V2), sheetTitle: 'A edit' });
    await a.engine.run();
    await importStore(b.repository, old);
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get(`versions:${V2.id}`).sheetTitle).toBe('A edit');
    expect(at.records.has('batches:late-b')).toBe(true);
    expect(at.kept).toEqual([]);
  });
  it('4 the same when that edit lands between the pull and the send', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.batches.push(bat('late-b', V2.id));
    await importStore(b.repository, old);
    b.link.before = async () => {
      await a.repository.saveVersion({ ...structuredClone(V2), sheetTitle: 'A edit' });
      await a.engine.run();
    };
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get(`versions:${V2.id}`).sheetTitle).toBe('A edit');
    expect(at.kept).toEqual([]);
  });
  // LIMIT, accepted. The same holds for a batch whose first send never arrived and which another device made
  // meanwhile: a tasting here then does bring the file's older churn notes back, and the newer ones are kept as a copy.
  it('5 LIMIT: the same record first sent by another device between the pull and the send', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.recipes.push(R);
    old.versions.push(ver('new-v1'));
    await importStore(b.repository, old);
    b.link.before = async () => {
      await a.repository.createRecipeWithVersion({ recipe: { ...R, name: 'Newest name' }, version: ver('new-v1') });
      await a.engine.run();
    };
    await settle(b, a);
    const at = await same(store, a, b);
    // Accepted: the copy sent last stands and the other is kept, as for any record made on two devices at once.
    expect([at.records.get('recipes:new-r').name, at.kept]).toEqual(['From A', ['clash:recipes:new-r']]);
  });
  it('6 the answer to the send is lost, and another device then changes the record', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.recipes.push(R);
    old.versions.push(ver('new-v1'));
    await importStore(b.repository, old);
    b.link.lose = true;
    expect((await b.engine.run()).end).toBe('offline');
    b.link.down = false;
    await a.engine.run();
    await a.repository.saveRecipe({ ...R, name: 'Newest name' });
    await a.engine.run();
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get('recipes:new-r').name).toBe('Newest name');
    expect(at.kept).toEqual([]);
  });
  it('7 changed by the maker after the import: an ordinary change on two devices, with its copy', async () => {
    const { store, a, b, old } = await start();
    b.link.down = true;
    await importStore(b.repository, old);
    await b.repository.saveRecipe({ ...R, name: 'Typed on B' });
    b.link.down = false;
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get('recipes:new-r').name).toBe('Typed on B');
    expect(at.kept).toEqual(['clash:recipes:new-r']);
  });
  it('8 a record set aside here is not written over by the older copy in the file', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    await a.repository.createRecipeWithVersion({ recipe: R, version: ver('new-v1') });
    await a.engine.run();
    await a.repository.saveVersion(ver('new-v1', { sheetTitle: 'Middle' }));
    await a.engine.run();
    const old = await file(a);
    const scale = { key: 'hardness', name: 'Hardness', low: 'soft', high: 'hard', kind: 'goldilocks', group: 'declared' };
    await a.repository.saveVersion(ver('new-v1', { declaredAxes: [scale] }));
    await a.engine.run();
    await b.engine.run();
    expect(await b.repository.getVersion('new-v1')).toBeUndefined();
    await importStore(b.repository, old);
    await b.engine.run();
    await b.engine.run();
    const at = await held(store);
    expect(at.records.get('versions:new-v1').declaredAxes).toEqual([scale]);
    expect(at.kept).toEqual([]);
    expect(await b.repository.waitingCount()).toBe(0);
  });
});

describe('what the maker does with an added record on a device that is behind', () => {
  const stands = async (store, a, b) => {
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get('versions:new-v2').sheetTitle).toBe('Middle');
    expect(at.kept).toHaveLength(1);
    expect(at.kept[0]).toMatch(/^late-(batch|child):versions:new-v2$/);
  };
  it('11 records a batch on an added version: the version stays as it was made from, and the newer one is a copy (D-11)', async () => {
    const { store, a, b, old } = await start();
    b.link.down = true;
    await importStore(b.repository, old);
    await b.repository.saveBatch(bat('mine-b', 'new-v2', 'made from Middle'));
    b.link.down = false;
    await stands(store, a, b);
  });
  it('12 makes a next version from an added version: the same', async () => {
    const { store, a, b, old } = await start();
    b.link.down = true;
    await importStore(b.repository, old);
    await b.repository.createVersion(childOf('mine-v', 'new-v2'));
    b.link.down = false;
    await stands(store, a, b);
  });
  it('13 has the batch form open during the pull and saves it after: the same', async () => {
    const { store, a, b, old } = await start();
    await importStore(b.repository, old);
    b.pens.add('versions:new-v2');
    await b.engine.run();
    await b.repository.saveBatch(bat('mine-b', 'new-v2', 'made from Middle'));
    b.pens.clear();
    await b.engine.applyHeld();
    expect((await b.repository.getVersion('new-v2')).sheetTitle).toBe('Middle');
    await stands(store, a, b);
  });
  it.each([false, true])('14 tastes an added batch: the newer churn notes stand beside the tasting, with no copy (the answer lost: %s)', async (lose) => {
    const { store, a, b, old } = await start();
    b.link.down = true;
    await importStore(b.repository, old);
    const mine = await b.repository.getBatch('new-b1');
    await b.repository.saveBatch(tasted(mine, 'B tasting'), { expected: mine });
    b.link.down = false;
    if (lose) {
      b.link.lose = true;
      expect((await b.engine.run()).end).toBe('offline');
      b.link.down = false;
    }
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get('batches:new-b1').churn.nextTimeNote).toBe('newest note');
    expect(at.records.get('batches:new-b1').tasting.note).toBe('B tasting');
    expect(at.kept).toEqual([]);
  });
  it('15 the same when the store holds the first state it was ever sent (rev 1)', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.batches.push(bat('one-b', V2.id, 'older'));
    await a.repository.saveBatch(bat('one-b', V2.id, 'newest note'));
    await a.engine.run();
    b.link.down = true;
    await importStore(b.repository, old);
    const mine = await b.repository.getBatch('one-b');
    await b.repository.saveBatch(tasted(mine, 'B tasting'), { expected: mine });
    b.link.down = false;
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get('batches:one-b').churn.nextTimeNote).toBe('newest note');
    expect(at.records.get('batches:one-b').tasting.note).toBe('B tasting');
    expect(at.kept).toEqual([]);
  });
  it('16 a third device changes the churn after the pull and before the send: all three parts of the work stand', async () => {
    const { store, a, b, old } = await start();
    const c = await device(store);
    b.link.down = true;
    await importStore(b.repository, old);
    const mine = await b.repository.getBatch('new-b1');
    await b.repository.saveBatch(tasted(mine, 'B tasting'), { expected: mine });
    b.link.down = false;
    b.link.before = async () => {
      const theirs = await c.repository.getBatch('new-b1');
      await c.repository.saveBatch({ ...theirs, churn: { ...theirs.churn, nextTimeNote: 'C note' } }, { expected: theirs });
      expect((await c.engine.run()).end).toBe('ok');
    };
    await settle(b, a, c);
    const at = await same(store, a, b, c);
    expect(at.records.get('batches:new-b1').churn.nextTimeNote).toBe('C note');
    expect(at.records.get('batches:new-b1').tasting.note).toBe('B tasting');
    expect(at.kept).toEqual([]);
  });
  it.each(['a', 'b'])('17 two devices import one file and A changes an added record; %s runs first: no copy', async (first) => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.recipes.push(R);
    old.versions.push(ver('new-v2', { sheetTitle: 'Middle' }));
    await importStore(a.repository, old);
    await importStore(b.repository, old);
    await a.repository.saveVersion(ver('new-v2', { sheetTitle: 'Edited on A' }));
    await (first === 'a' ? settle(a, b) : settle(b, a));
    const at = await same(store, a, b);
    expect(at.records.get('versions:new-v2').sheetTitle).toBe('Edited on A');
    expect(at.kept).toEqual([]);
  });
  it('19 the same file on two devices, the form open here during the pull, then saved over: no copy', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.recipes.push(R);
    old.versions.push(ver('new-v2', { sheetTitle: 'Middle' }));
    await importStore(a.repository, structuredClone(old));
    await importStore(b.repository, old);
    b.pens.add('versions:new-v2');
    await a.engine.run();
    await b.engine.run();
    await b.repository.saveVersion(ver('new-v2', { sheetTitle: 'Saved on B' }));
    b.pens.clear();
    await b.engine.applyHeld();
    await settle(b, a);
    const at = await same(store, a, b);
    expect(at.records.get('versions:new-v2').sheetTitle).toBe('Saved on B');
    expect(at.kept).toEqual([]);
  });
  it('18 the store refuses an added version for its Sheet code, and its batch with it: the next Import still runs', async () => {
    const store = central(newMaker());
    const [a, b] = [await device(store), await device(store)];
    const old = await file(a);
    old.recipes.push(R);
    old.versions.push(ver('new-v1'), ver('dup', { sheetCode: codeFromVersionId('taken') }));
    old.batches.push(bat('dup-b', 'dup'));
    await importStore(b.repository, old);
    b.link.before = async () => {
      await a.repository.createVersion(ver('taken', { recipeId: V2.recipeId }));
      await a.engine.run();
    };
    for (let i = 0; i < 3; i += 1) await b.engine.run();
    expect(await b.repository.waitingCount()).toBe(1);
    expect(await b.repository.unsentForImport()).toBe(0);
    old.recipes.push({ id: 'next-r', name: 'Next', description: '' });
    old.versions.push(ver('next-v', { recipeId: 'next-r' }));
    expect(await importStore(b.repository, old)).toMatchObject({ ok: true, added: { recipes: 1, versions: 1, batches: 0 } });
  });
});

describe('the import transaction beside competing writes', () => {
  const draft = (versionId) => buildDraftRecord({ versionId, kind: 'plan', payload: { reason: 'x' }, now: '2026-12-25T00:00:00.000Z' });
  it('9 a draft kept, a save and a second import at the same moment, 8 orders', { timeout: 30000 }, async () => {
    const seen = {};
    for (let round = 0; round < 8; round += 1) {
      const store = central(newMaker());
      const b = await device(store);
      const other = b.second();
      await other.getAll();
      const old = await file(b);
      const added = ver(`race-${round}`, { recipeId: V2.recipeId });
      old.versions = old.versions.map((v) => (v.id === V2.id ? { ...v, sheetTitle: 'from the file' } : v));
      old.versions.push(added);
      const jobs = [
        ['import', () => importStore(b.repository, old)],
        ['import2', () => importStore(other, old)],
        ['draft', () => other.saveDraft(draft(V2.id))],
        ['save', () => other.saveVersion({ ...structuredClone(V2), sheetTitle: 'saved' })],
      ];
      for (let k = 0; k < round % 4; k += 1) jobs.push(jobs.shift());
      if (round >= 4) jobs.reverse();
      const got = Object.fromEntries(await Promise.all(jobs.map(async ([name, run], index) => { for (let t = 0; t < (round * index) % 5; t += 1) await null; return [name, await run()]; })));
      expect((await b.repository.getVersion(V2.id)).sheetTitle).toBe('saved');
      const landed = [got.import, got.import2].filter((r) => r?.ok);
      expect(Boolean(await b.repository.getVersion(added.id))).toBe(landed.length > 0);
      const key = `${got.import?.ok ? 'in' : 'out'}/${got.import2?.ok ? 'in' : 'out'}`;
      seen[key] = (seen[key] ?? 0) + 1;
    }
    expect(Object.keys(seen).length).toBeGreaterThan(1);
  });
  it('10 a row that cannot be stored part way leaves everything as it was', async () => {
    const b = await device(central(newMaker()));
    const before = JSON.stringify(await b.repository.exportAll());
    const old = await file(b);
    old.recipes.push(R);
    old.versions.push({ ...ver('new-v1'), odd: () => {} });
    const got = await importStore(b.repository, old);
    expect(got.ok).toBe(false);
    expect(JSON.stringify(await b.repository.exportAll())).toBe(before);
    expect(await b.repository.waitingCount()).toBe(0);
  });
});
