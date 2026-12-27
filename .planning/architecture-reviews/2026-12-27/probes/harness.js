import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
export const APP = '/Users/mark/Documents/projects/sprinkles/app/';
export const { createRepository } = await import(APP + 'src/store/repository.js');
export const { seedIfEmpty } = await import(APP + 'src/store/seed.js');
export const { DB_NAME } = await import(APP + 'src/store/db.js');
export const { seedRecipeGroups } = await import(APP + 'src/data/seed-recipes.js');
export const { DATA_VERSION } = await import(APP + 'src/domain/dataVersion.js');
export const { sameRecord } = await import(APP + 'src/domain/canonical.js');
export const { createClient } = await import(APP + 'src/central/client.js');
export const { runFirstCopy } = await import(APP + 'src/central/firstCopy.js');
export const { createSync } = await import(APP + 'src/central/sync.js');
export const { fakeCentral } = await import(APP + 'tests/fake-central.js');
export const { chaos } = await import(APP + 'tests/chaos.js');
export { IDBFactory };

export function fakeLocks() {
  const held = new Set();
  return {
    async request(name, options, callback) {
      if (options?.ifAvailable && held.has(name)) return callback(null);
      held.add(name);
      try { return await callback({ name }); } finally { held.delete(name); }
    },
  };
}
export function fakeChannel() {
  const channel = { posted: [], postMessage(m) { channel.posted.push(m); }, close() {} };
  return channel;
}
export const group = (recipeId) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === recipeId));

// One device over its own database. `transportRef.current` is the store it talks to, so a probe can swap it.
export async function device(transportRef, { pens = new Set(), now = () => 1_000_000, ...options } = {}) {
  const factory = new IDBFactory();
  globalThis.indexedDB = factory;
  const repository = createRepository();
  await seedIfEmpty(repository);
  const client = createClient({ transport: (path, init) => transportRef.current(path, init) });
  const first = await runFirstCopy({ repository, client, secureContext: false });
  const engine = createSync({ repository, client, now, sleep: async () => {}, openPens: () => [...pens], tabPens: () => [...pens], locks: fakeLocks(), channel: fakeChannel(), ...options });
  await engine.reread();
  return { repository, client, engine, factory, pens, first };
}
export async function theStore(central) {
  const records = new Map();
  const kept = new Map();
  let after = 0;
  for (;;) {
    const response = await central(`/api/changes?after=${after}&limit=100`, { headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
    const page = await response.json();
    for (const item of page.items) {
      if (item.kind === 'record') records.set(`${item.tbl}:${item.id}`, { rev: item.rev, seq: item.seq, body: JSON.parse(item.body) });
      else kept.set(item.keptId, { why: item.why, tbl: item.tbl, id: item.id, body: JSON.parse(item.body), clearedAt: item.clearedAt });
    }
    if (!page.next) break;
    after = page.cursor;
  }
  return { records, kept };
}
