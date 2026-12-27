import { describe, expect, it } from 'vitest';
import { IDBFactory, createRepository, seedIfEmpty, DB_NAME } from './harness.js';

describe('an older build opens a database a newer build has upgraded', () => {
  it('fails at boot', async () => {
    const factory = new IDBFactory();
    globalThis.indexedDB = factory;
    // A newer build has been here: the database stands one version above this build's.
    await new Promise((resolve, reject) => {
      const req = factory.open(DB_NAME, 13);
      req.onupgradeneeded = () => req.result.createObjectStore('versions', { keyPath: 'id' });
      req.onsuccess = () => { req.result.close(); resolve(); };
      req.onerror = () => reject(req.error);
    });
    const repository = createRepository();
    let error = null;
    try { await seedIfEmpty(repository, { records: false }); } catch (e) { error = e; }
    console.log('boot error:', error?.name, '-', error?.message);
    expect(error?.name).toBe('VersionError');
  });
});
