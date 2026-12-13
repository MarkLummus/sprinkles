// Phase 16: the first copy as a plain module (SYNC-01, SYNC-02, STORE-04). It asks the central store for
// the maker's whole copy page by page, proves the copy whole and consistent, and only then replaces the
// device's recipes, versions and batches, once, through repository.applyFirstCopy. Until that one write
// nothing on the device changes, so every way of stopping leaves the device as it was.
//
// No React, no DOM beyond what is injected. It takes a client (the one in client.js, or a fake), never a
// request function, so no module but client.js can hold one. The module does nothing at import beyond
// declaring.
//
// The device-side checks exist because validateStoreFile is a shape check only: it passes an empty, cut or
// orphaned copy (review K38). The seed-ids check holds because the Worker writes the whole seed for every
// maker (D-01) and nothing removes a record (STORE-03); a later phase that lets the maker delete a seeded
// record changes it with it. The same holds for "total at least 1 and a recipe": D-01 seeds every maker on
// its first request, so an empty copy is a fault here; a phase that allows a maker with no records
// revisits it.
import { DATA_VERSION } from '../domain/dataVersion.js';
import { sheetCodeProblems } from '../domain/sheetCode.js';
import { BATCH_SCHEMA_VERSION } from '../domain/batch.js';
import { VERSION_SCHEMA_VERSION } from '../data/olive-oil.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { catalogConflicts } from '../store/seedTables.js';
import { STORE_SCHEMA_VERSION, validateStoreFile } from '../store/transfer.js';
import { getCopyPage } from './client.js';

const DEFAULT_LIMIT = 200;
// How long Ready waits for an active service worker before it leaves out the offline sentence (D-10).
const SERVICE_WORKER_WAIT_MS = 10000;
const TABLES = ['recipes', 'versions', 'batches'];

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// Every (tbl, id) the Worker writes for every maker, from the seed this device ships.
function seedKeys() {
  const keys = [];
  for (const group of seedRecipeGroups) {
    keys.push(`recipes:${group.recipe.id}`);
    for (const version of group.versions) keys.push(`versions:${version.id}`);
    for (const batch of group.batches) keys.push(`batches:${batch.id}`);
  }
  return keys;
}

function duplicateIds(records) {
  const seen = new Set();
  const twice = new Set();
  for (const record of records) {
    if (seen.has(record.id)) twice.add(record.id);
    seen.add(record.id);
  }
  return [...twice];
}

/**
 * wholeCopyProblems({ recipes, versions, batches, total, received, scales, problems }) -> string[]. Pure:
 * the problems that make a copy not whole or not consistent, empty when it is. `recipes`, `versions` and
 * `batches` are the parsed record bodies. `scales` and `problems` are the device's own reference tables;
 * when given, the copy's versions are checked against them as an Import checks (catalogConflicts).
 */
export function wholeCopyProblems({ recipes, versions, batches, total, received, scales, problems }) {
  const found = [];
  if (received !== total) found.push(`The copy holds ${received} records of ${total}.`);
  if (!(total >= 1)) found.push('The copy is empty.');
  if (recipes.length < 1) found.push('The copy holds no recipe.');

  const keys = new Set([
    ...recipes.map((record) => `recipes:${record.id}`),
    ...versions.map((record) => `versions:${record.id}`),
    ...batches.map((record) => `batches:${record.id}`),
  ]);
  for (const key of seedKeys()) if (!keys.has(key)) found.push(`The copy lacks the seeded record ${key}.`);

  for (const [name, records] of [['recipe', recipes], ['version', versions], ['batch', batches]]) {
    for (const id of duplicateIds(records)) found.push(`The copy holds the ${name} ${id} twice.`);
  }

  const recipeIds = new Set(recipes.map((record) => record.id));
  const versionIds = new Set(versions.map((record) => record.id));
  const batchIds = new Set(batches.map((record) => record.id));
  const recipesWithAVersion = new Set(versions.map((record) => record.recipeId));
  for (const recipe of recipes) {
    if (!recipesWithAVersion.has(recipe.id)) found.push(`The recipe ${recipe.id} has no version in the copy.`);
  }
  for (const version of versions) {
    if (!recipeIds.has(version.recipeId)) found.push(`The version ${version.id} names the recipe ${version.recipeId}, which is not in the copy.`);
    if (version.parentVersionId != null && !versionIds.has(version.parentVersionId)) {
      found.push(`The version ${version.id} names the parent ${version.parentVersionId}, which is not in the copy.`);
    }
    if (version.citedBatchId != null && !batchIds.has(version.citedBatchId)) {
      found.push(`The version ${version.id} cites the batch ${version.citedBatchId}, which is not in the copy.`);
    }
    if (version.schemaVersion > VERSION_SCHEMA_VERSION) {
      found.push(`The version ${version.id} is at shape ${version.schemaVersion}, newer than this app reads (${VERSION_SCHEMA_VERSION}).`);
    }
  }
  for (const batch of batches) {
    if (!versionIds.has(batch.versionId)) found.push(`The batch ${batch.id} names the version ${batch.versionId}, which is not in the copy.`);
    if (batch.schemaVersion > BATCH_SCHEMA_VERSION) {
      found.push(`The batch ${batch.id} is at shape ${batch.schemaVersion}, newer than this app reads (${BATCH_SCHEMA_VERSION}).`);
    }
  }

  for (const problem of sheetCodeProblems([], versions)) {
    found.push(
      problem.kind === 'clash'
        ? `The versions ${problem.versionId} and ${problem.otherVersionId} share the Sheet code ${problem.code}.`
        : `The version ${problem.versionId} changes its Sheet code.`,
    );
  }

  if (scales !== undefined || problems !== undefined) {
    for (const conflict of catalogConflicts({ scales, problems, versions })) {
      found.push(`The copy conflicts with this device's scales or problems (${conflict.kind}).`);
    }
  }
  return found;
}

// Pages through the central copy. Returns { records, total, cursor } with every page checked on its
// arrival, or { end } for the way it stopped. Nothing it learns is trusted on the page's word (K39).
async function pageThroughCopy({ client, limit, onProgress }) {
  const records = [];
  const seen = new Set();
  let total;
  let maxPages;
  let cursor = 0;
  let pages = 0;
  for (;;) {
    pages += 1;
    const answer = await client.getCopyPage({ after: cursor, limit });
    if (!answer.ok) {
      if (answer.kind === 'tooOld') return { end: { end: 'tooOld' } };
      if (answer.kind === 'signedOut') return { end: { end: 'signedOut' } };
      if (answer.kind === 'offline' && pages === 1) return { end: { end: 'noConnection' } };
      return { end: { end: 'stopped', kind: answer.kind } };
    }
    const page = answer.data;
    const invalid = { end: { end: 'stopped', kind: 'invalid' } };
    if (page.dataVersion !== DATA_VERSION) return invalid;
    if (!Number.isSafeInteger(page.total) || page.total < 0) return invalid;
    if (!Array.isArray(page.records) || typeof page.next !== 'boolean' || !Number.isSafeInteger(page.cursor)) return invalid;
    if (pages === 1) {
      total = page.total;
      maxPages = Math.ceil(total / limit) + 1;
    } else if (page.total !== total) {
      return invalid;
    }
    let last = cursor;
    for (const record of page.records) {
      const sound =
        isPlainObject(record) &&
        typeof record.tbl === 'string' &&
        typeof record.id === 'string' &&
        typeof record.body === 'string' &&
        Number.isSafeInteger(record.rev) &&
        Number.isSafeInteger(record.seq);
      if (!sound || record.seq <= last) return invalid;
      const key = `${record.tbl}:${record.id}`;
      if (seen.has(key)) return invalid;
      seen.add(key);
      last = record.seq;
      records.push(record);
    }
    if (page.records.length > 0 && page.cursor !== last) return invalid;
    onProgress?.({ received: records.length, total });
    if (!page.next) return { records, total, cursor: page.records.length > 0 ? last : cursor };
    if (page.records.length === 0 || pages >= maxPages) return invalid;
    cursor = last;
  }
}

// Ready says whether the app can be used without a connection: only when a service worker is active
// within a bounded wait, in a secure context (D-10). Anything else is Ready without that promise.
async function offlineReady({ serviceWorkerReady, secureContext, waitMs }) {
  if (secureContext !== true || typeof serviceWorkerReady !== 'function') return false;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), waitMs);
  });
  try {
    const active = Promise.resolve(serviceWorkerReady()).then(
      (registration) => Boolean(registration?.active),
      () => false,
    );
    return await Promise.race([active, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function defaultServiceWorkerReady() {
  const container = globalThis.navigator?.serviceWorker;
  return container ? () => container.ready : undefined;
}

/**
 * runFirstCopy(...) -> one of
 *   { end: 'ready', offline }        the copy is stored (by this call or another tab's)
 *   { end: 'tooOld' }                the central store holds a newer data version
 *   { end: 'signedOut' }             a request came back as an opaque redirect (D-13)
 *   { end: 'noConnection' }          no answer to the first request (D-12)
 *   { end: 'stopped', kind }         anything else; kind is offline, updating, failed, invalid or storage
 * `onProgress({ received, total })` is called after each page, never before the first.
 */
export async function runFirstCopy({
  repository,
  client = { getCopyPage },
  limit = DEFAULT_LIMIT,
  serviceWorkerReady = defaultServiceWorkerReady(),
  secureContext = globalThis.isSecureContext === true,
  now = () => new Date().toISOString(),
  onProgress,
  serviceWorkerWaitMs = SERVICE_WORKER_WAIT_MS,
}) {
  const paged = await pageThroughCopy({ client, limit, onProgress });
  if (paged.end) return paged.end;
  const { records, total, cursor } = paged;
  const stopped = (kind) => ({ end: 'stopped', kind });

  // Parse each body and group by table. An envelope that names another table, or an id that is not the
  // body's own, is a copy that is not what it says (A20).
  const grouped = { recipes: [], versions: [], batches: [] };
  const bodies = [];
  const problems = [];
  for (const record of records) {
    let body;
    try {
      body = JSON.parse(record.body);
    } catch {
      return stopped('invalid');
    }
    if (!TABLES.includes(record.tbl) || !isPlainObject(body)) return stopped('invalid');
    if (body.id !== record.id) problems.push(`The record ${record.tbl}:${record.id} holds a body with another id.`);
    grouped[record.tbl].push(body);
    bodies.push(body);
  }

  let device;
  try {
    device = await repository.exportAll();
  } catch {
    return stopped('storage');
  }
  problems.push(
    ...wholeCopyProblems({
      ...grouped,
      total,
      received: records.length,
      scales: device.scales,
      problems: device.problems,
    }),
  );
  if (problems.length > 0) return stopped('invalid');

  const file = {
    app: 'sprinkles',
    schemaVersion: STORE_SCHEMA_VERSION,
    ...grouped,
    library: device.library,
    machines: device.machines,
    styles: device.styles,
    scales: device.scales,
    problems: device.problems,
  };
  if (!validateStoreFile(file).ok) return stopped('invalid');

  const bases = records.map((record, index) => ({
    key: `${record.tbl}:${record.id}`,
    tbl: record.tbl,
    id: record.id,
    rev: record.rev,
    seq: record.seq,
    base: bodies[index],
  }));
  try {
    await repository.applyFirstCopy({
      ...grouped,
      bases,
      state: { key: 'device', dataVersion: DATA_VERSION, cursor, copiedAt: now() },
    });
  } catch {
    return stopped('storage');
  }
  // Applied here or by another tab: the device holds a copy either way.
  return { end: 'ready', offline: await offlineReady({ serviceWorkerReady, secureContext, waitMs: serviceWorkerWaitMs }) };
}
