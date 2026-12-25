// The four seed tables travel in the store file with the library (LIB-09,
// decision 20): an export from one profile imported into a fresh one restores
// machines, styles, scales and problems; the stored row stays on a shared id,
// local rows the file lacks stay, and import never deletes (261225-041: Import
// only adds). The import also refuses a file whose added rows would leave a store
// a valid batch cannot be recorded against (the four-core-scale rule, a version
// declaring a key that is core, two problems with one name). Real IndexedDB through fake-indexeddb, a fresh
// IDBFactory per test; fake-indexeddb/auto comes first because repository.js
// opens its store on import.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { describe, it, beforeEach, expect } from 'vitest';
import { createRepository } from './repository.js';
import { seedIfEmpty } from './seed.js';
import { exportStore, importStore, validateStoreFile, OLDER_EXPORT_MESSAGE, STORE_SCHEMA_VERSION, IMPORT_STORAGE_ERROR } from './transfer.js';
import { storeFileOf, stampedSeedVersions } from './storeFile.fixtures.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { CORE_SCALE_COUNT } from '../domain/catalog.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { createChildVersion } from '../domain/lineage.js';
import { codeFromVersionId } from '../domain/sheetCode.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

async function seededProfile() {
  const repository = createRepository();
  await seedIfEmpty(repository);
  return repository;
}

const serialised = (value) => JSON.parse(JSON.stringify(value));

// The file's scales with sweetness demoted to a declared scale and one new core row.
const CREAMINESS = { id: 'creaminess', key: 'creaminess', name: 'Creaminess', low: 'thin', high: 'rich', kind: 'goldilocks', group: 'core', order: 7 };
const demoteSweetness = (scales) => scales.map((row) => (row.key === 'sweetness' ? { ...row, group: 'declared' } : row));

describe('the four tables round-trip through the store file (LIB-09, decision 20, criterion 8)', () => {
  it('the store file is schema 9', () => {
    expect(STORE_SCHEMA_VERSION).toBe(9);
  });

  it('an export from a seeded profile imported into a fresh, never-seeded profile restores all four tables', async () => {
    const source = await seededProfile();
    const file = serialised(await exportStore(source));
    expect(file.schemaVersion).toBe(9);
    for (const table of ['machines', 'styles', 'scales', 'problems']) expect(file[table].length).toBeGreaterThan(0);
    expect(validateStoreFile(file)).toEqual({ ok: true, errors: [] });

    globalThis.indexedDB = new IDBFactory();
    const target = createRepository();
    expect(await target.listScales()).toEqual([]);
    expect(await importStore(target, file)).toMatchObject({ ok: true, errors: [] });

    expect(await target.listMachines()).toEqual(file.machines);
    expect(await target.listStyles()).toEqual(file.styles);
    expect(await target.listScales()).toEqual(file.scales);
    expect(await target.listProblems()).toEqual(file.problems);
    expect(await target.listLibrary()).toEqual(file.library);
    // The seed catalog's own rows are what came back, not some other set.
    const byId = (rows) => [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect(byId(await target.listScales())).toEqual(byId(SEED_CATALOG.scales));
  });

  it('the stored row stays on a shared id, a new id is added, and a local row the file lacks stays', async () => {
    const repository = await seededProfile();
    // A profile holding an extra local machine and a local hardness scale in other words.
    const db = await openDB('sprinkles');
    await db.put('scales', { ...SEED_CATALOG.scales[0], name: 'Local hardness', low: 'mushy', high: 'rock' });
    db.close();
    await repository.importAll({
      recipes: [],
      versions: [],
      batches: [],
      library: [],
      machines: [{ id: 'local-machine', name: 'Local machine', minFillG: 100, maxFillG: null, order: 9 }],
      styles: [],
      scales: [],
      problems: [],
    });
    expect((await repository.listScales()).find((row) => row.id === 'hardness').name).toBe('Local hardness');

    const file = storeFileOf({ machines: [...structuredClone(SEED_CATALOG.machines), { id: 'file-machine', name: 'File machine', minFillG: 200, maxFillG: 900, order: 10 }] });
    expect(await importStore(repository, file)).toMatchObject({ ok: true, errors: [] });

    expect((await repository.listScales()).find((row) => row.id === 'hardness').name).toBe('Local hardness');
    const machineIds = (await repository.listMachines()).map((row) => row.id);
    expect(machineIds).toContain('local-machine');
    expect(machineIds).toContain('file-machine');
    expect(await repository.listMachines()).toHaveLength(SEED_CATALOG.machines.length + 2);
  });

  it('importing the same file twice leaves the same eight stores as importing it once', async () => {
    const source = await seededProfile();
    const file = serialised(await exportStore(source));

    globalThis.indexedDB = new IDBFactory();
    const target = createRepository();
    expect(await importStore(target, file)).toMatchObject({ ok: true, errors: [] });
    const once = await target.exportAll();
    expect(await importStore(target, file)).toMatchObject({ ok: true, errors: [] });
    expect(await target.exportAll()).toEqual(once);
  });

  it('a file missing the styles array, and a schema-8 file, are refused with no store changed', async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();

    const missingStyles = serialised(storeFileOf());
    delete missingStyles.styles;
    const noStyles = await importStore(repository, missingStyles);
    expect(noStyles.ok).toBe(false);
    expect(noStyles.errors).toContain('$.styles: expected an array');

    const schema8 = serialised({ ...storeFileOf(), schemaVersion: 8 });
    const older = await importStore(repository, schema8);
    expect(older.ok).toBe(false);
    expect(older.errors[0]).toBe(OLDER_EXPORT_MESSAGE);

    expect(await repository.exportAll()).toEqual(before);
  });
});

describe("a version's serving temperature survives the round trip (D-19)", () => {
  it('olive oil v1 saved with -12.5 comes back -12.5, and every other seeded version keeps its own Ice Ed figure', async () => {
    const source = await seededProfile();
    const oliveOil = await source.getVersion('olive-oil-ice-cream-v1');
    expect(oliveOil.serveTempC).toBeNull();
    await source.saveVersion({ ...oliveOil, serveTempC: -12.5 });
    const file = serialised(await exportStore(source));
    expect(validateStoreFile(file)).toEqual({ ok: true, errors: [] });

    globalThis.indexedDB = new IDBFactory();
    const target = createRepository();
    expect(await importStore(target, file)).toMatchObject({ ok: true, errors: [] });

    expect((await target.getVersion('olive-oil-ice-cream-v1')).serveTempC).toBe(-12.5);
    const seeded = seedRecipeGroups.flatMap((group) => group.versions);
    for (const version of seeded.filter((entry) => entry.id !== 'olive-oil-ice-cream-v1')) {
      expect((await target.getVersion(version.id)).serveTempC, version.id).toBe(version.iceEd.servingTemperatureC);
    }
    // A copied Ice Ed figure survives the trip, and an unknown one stays null.
    expect((await target.getVersion('mexican-chocolate-v1')).serveTempC).toBe(-15);
    expect((await target.getVersion('underbelly-light-base-v1')).serveTempC).toBeNull();
  });

  it('a version without the serveTempC key is refused at its path, and nothing is written', async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();
    const [oliveOil] = stampedSeedVersions();
    const { serveTempC, ...without } = oliveOil;
    expect(serveTempC).toBeNull();

    const result = await importStore(repository, serialised(storeFileOf({ versions: [without] })));

    expect(result.ok).toBe(false);
    expect(result.errors.some((error) => error.startsWith('$.versions[0].serveTempC'))).toBe(true);
    expect(await repository.exportAll()).toEqual(before);
  });
});

describe('the import refuses a store a valid batch cannot be recorded against', () => {
  it(`a file whose scales table adds a fifth core row is refused with the core-count message, and no store changes (Sprinkles reads exactly ${CORE_SCALE_COUNT})`, async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();
    const file = serialised(storeFileOf({ scales: [...structuredClone(SEED_CATALOG.scales), CREAMINESS] }));

    const result = await importStore(repository, file);

    expect(result).toEqual({
      ok: false,
      errors: ['$.scales: the scales table would hold 5 core scales after this import; Sprinkles reads exactly 4'],
    });
    expect(await repository.exportAll()).toEqual(before);
  });

  it('a file whose scales replace the four core rows words (same ids) imports, and they are left out', async () => {
    const repository = await seededProfile();
    const scales = structuredClone(SEED_CATALOG.scales).map((row) => (row.group === 'core' ? { ...row, name: `${row.name} (reworded)` } : row));

    expect(await importStore(repository, serialised(storeFileOf({ scales })))).toMatchObject({ ok: true, errors: [], added: { scales: 0 }, here: { scales: scales.length } });

    const held = await repository.listScales();
    expect(held.find((row) => row.id === 'hardness').name).toBe('Hardness');
    expect(held).toHaveLength(SEED_CATALOG.scales.length);
  });

  it('a file with no versions that demotes sweetness and promotes oil imports, and both stored scales stay as they are', async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();
    const scales = demoteSweetness(structuredClone(SEED_CATALOG.scales)).map((row) => (row.key === 'oil' ? { ...row, group: 'core' } : row));

    expect(await importStore(repository, serialised(storeFileOf({ versions: [], scales })))).toMatchObject({ ok: true, errors: [], added: { scales: 0 } });

    expect(await repository.exportAll()).toEqual(before);
  });

  it('a new version declaring a key that is core here is refused, and nothing is written', async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();
    const scales = demoteSweetness(structuredClone(SEED_CATALOG.scales));
    const [oliveOil] = stampedSeedVersions();
    const added = { ...oliveOil, id: 'olive-oil-sweet', sheetCode: codeFromVersionId('olive-oil-sweet'), declaredAxes: [{ key: 'sweetness', name: 'Sweetness', low: 'not enough', high: 'too much', kind: 'goldilocks', group: 'declared' }] };

    const result = await importStore(repository, serialised(storeFileOf({ recipes: await repository.listRecipes(), versions: [added], scales })));

    expect(result).toEqual({
      ok: false,
      errors: ['$.scales: "sweetness" would be a core scale after this import, but version "olive-oil-sweet" declares its own scale under that key'],
    });
    expect(await repository.exportAll()).toEqual(before);
  });

  it('a file whose version replaces olive oil v1 with a copy declaring only Body imports, and the stored version stays', async () => {
    const repository = await seededProfile();
    const scales = demoteSweetness(structuredClone(SEED_CATALOG.scales)).map((row) => (row.key === 'oil' ? { ...row, group: 'core' } : row));
    const [oliveOil] = stampedSeedVersions();
    const bodyOnly = { ...oliveOil, declaredAxes: oliveOil.declaredAxes.filter((axis) => axis.key === 'body') };
    expect(bodyOnly.declaredAxes).toHaveLength(1);

    expect(await importStore(repository, serialised(storeFileOf({ versions: [bodyOnly], scales })))).toMatchObject({ ok: true, errors: [], added: { versions: 0 }, here: { versions: 1 } });

    expect((await repository.getVersion('olive-oil-ice-cream-v1')).declaredAxes).toHaveLength(oliveOil.declaredAxes.length);
    expect((await repository.listScales()).find((row) => row.key === 'oil').group).toBe('declared');
  });

  it('a file that demotes sweetness and adds a core Creaminess row is refused: sweetness stays core here, so the row would be a fifth', async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();
    const scales = [...demoteSweetness(structuredClone(SEED_CATALOG.scales)), CREAMINESS];

    expect(await importStore(repository, serialised(storeFileOf({ versions: [], scales })))).toEqual({
      ok: false,
      errors: ['$.scales: the scales table would hold 5 core scales after this import; Sprinkles reads exactly 4'],
    });

    expect(await repository.exportAll()).toEqual(before);
  });

  it('a file whose problems add a second row under an existing name is refused, while one that renames the row itself imports and is left out', async () => {
    const repository = await seededProfile();
    const before = await repository.exportAll();
    const duplicate = { id: 'icy', name: 'Coarse, icy', order: 5 };

    const refused = await importStore(repository, serialised(storeFileOf({ problems: [...structuredClone(SEED_CATALOG.problems), duplicate] })));

    expect(refused.ok).toBe(false);
    expect(refused.errors).toEqual(['$.problems: "Coarse, icy" would name more than one problem after this import (ids coarse-icy, icy)']);
    expect(await repository.exportAll()).toEqual(before);

    const renamed = structuredClone(SEED_CATALOG.problems).map((row) => (row.id === 'coarse-icy' ? { ...row, name: 'Coarse and icy' } : row));
    expect(await importStore(repository, serialised(storeFileOf({ problems: renamed })))).toMatchObject({ ok: true, errors: [], added: { problems: 0 } });
    expect((await repository.listProblems()).find((row) => row.id === 'coarse-icy').name).toBe('Coarse, icy');
  });
});

// The arrays a file carries, as repository.importAll takes them.
const arraysOf = (file) => ({
  recipes: file.recipes,
  versions: file.versions,
  batches: file.batches,
  library: file.library,
  machines: file.machines,
  styles: file.styles,
  scales: file.scales,
  problems: file.problems,
});

// A file whose scales are the seeded ones with sweetness demoted and one new core
// row: four core rows of its own, so it passes alone into a store with no scales.
const swapSweetnessFor = (id, name) =>
  serialised(
    storeFileOf({
      versions: [],
      scales: [...demoteSweetness(structuredClone(SEED_CATALOG.scales)), { ...CREAMINESS, id, key: id, name }],
    }),
  );

describe('two imports that each pass alone cannot together commit a conflicting store (T-09-36, T-09-46)', () => {
  const CORE_FIVE_MESSAGE = '$.scales: the scales table would hold 5 core scales after this import; Sprinkles reads exactly 4';

  it('transaction level: after file B imports, a direct importAll of file A answers a core count of 5 and changes nothing', async () => {
    const repository = createRepository();
    const fileA = swapSweetnessFor('creaminess', 'Creaminess');
    const fileB = swapSweetnessFor('chewiness', 'Chewiness');

    expect(await importStore(repository, fileB)).toMatchObject({ ok: true, errors: [] });
    const afterB = await repository.exportAll();

    expect(await repository.importAll(arraysOf(fileA))).toEqual({ ok: false, errors: [CORE_FIVE_MESSAGE] });
    expect(await repository.exportAll()).toEqual(afterB);
  });

  it('importStore level: the message names 5 core scales, not the storage error, and the stores hold exactly what B left', async () => {
    const repository = createRepository();
    const secondTab = createRepository();
    const fileA = swapSweetnessFor('creaminess', 'Creaminess');
    const fileB = swapSweetnessFor('chewiness', 'Chewiness');
    let afterB;
    const racing = {
      ...repository,
      async importAll(arrays) {
        expect(await importStore(secondTab, fileB)).toMatchObject({ ok: true, errors: [] });
        afterB = await repository.exportAll();
        return repository.importAll(arrays);
      },
    };

    const result = await importStore(racing, fileA);

    expect(result).toEqual({ ok: false, errors: [CORE_FIVE_MESSAGE] });
    expect(result.errors).not.toContain(IMPORT_STORAGE_ERROR);
    expect((await repository.listScales()).some((row) => row.id === 'chewiness')).toBe(true);
    expect((await repository.listScales()).some((row) => row.id === 'creaminess')).toBe(false);
    expect(await repository.exportAll()).toEqual(afterB);
  });

  it('one five-core file gives the same count through importStore and through a direct importAll', async () => {
    const repository = await seededProfile();
    const file = serialised(storeFileOf({ scales: [...structuredClone(SEED_CATALOG.scales), CREAMINESS] }));

    const viaImportStore = await importStore(repository, file);
    const viaTransaction = await repository.importAll(arraysOf(file));

    expect(viaImportStore.errors).toEqual([CORE_FIVE_MESSAGE]);
    expect(viaTransaction).toEqual({ ok: false, errors: [CORE_FIVE_MESSAGE] });
  });

  it('the declared-key race: a version another tab declares under a key the file makes core aborts the import with its message', async () => {
    const repository = createRepository();
    const secondTab = createRepository();
    const fileC = swapSweetnessFor('creaminess', 'Creaminess');
    const [oliveOil] = stampedSeedVersions();
    const child = {
      ...createChildVersion(
        oliveOil,
        {
          versionLabel: 'Creamier',
          reason: null,
          citedBatchId: null,
          rows: oliveOil.rows,
          method: oliveOil.method,
          sheetTitle: oliveOil.sheetTitle,
          sheetDescription: oliveOil.sheetDescription,
          authored: oliveOil.authored,
        },
        { id: 'olive-oil-creamier', now: '2026-10-19T09:00:00.000Z' },
      ),
      declaredAxes: [{ key: 'creaminess', name: 'Creaminess', low: 'thin', high: 'rich', kind: 'goldilocks', group: 'declared' }],
    };
    let afterCompetingWrite;
    const racing = {
      ...repository,
      async importAll(arrays) {
        await secondTab.createVersion(child);
        afterCompetingWrite = await repository.exportAll();
        return repository.importAll(arrays);
      },
    };

    const result = await importStore(racing, fileC);

    expect(result).toEqual({
      ok: false,
      errors: ['$.scales: "creaminess" would be a core scale after this import, but version "olive-oil-creamier" declares its own scale under that key'],
    });
    expect(result.errors).not.toContain(IMPORT_STORAGE_ERROR);
    expect(afterCompetingWrite.versions.map((version) => version.id)).toContain('olive-oil-creamier');
    expect(await repository.exportAll()).toEqual(afterCompetingWrite);
    expect((await repository.listScales()).some((row) => row.id === 'creaminess')).toBe(false);
  });
});
