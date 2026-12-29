import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it } from 'vitest';
import { DB_NAME, DB_VERSION } from './db.js';
import { createRepository } from './repository.js';
import { NEWER_BUILD_LINE, OPEN_FAILED_LINE, openFailureLine } from './openFailure.js';
import { seedIfEmpty } from './seed.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe('the line for a store that does not open', () => {
  it('says to close every tab when a newer build has raised the database', async () => {
    (await openDB(DB_NAME, DB_VERSION + 1)).close();
    const error = await seedIfEmpty(createRepository()).then(() => null, (reason) => reason);
    expect(error).not.toBeNull();
    expect(openFailureLine(error)).toBe(NEWER_BUILD_LINE);
  });

  it('keeps the reload line for every other failure', () => {
    expect(openFailureLine(new DOMException('gone', 'UnknownError'))).toBe(OPEN_FAILED_LINE);
    expect(openFailureLine(new Error('no name of its own'))).toBe(OPEN_FAILED_LINE);
    expect(openFailureLine(undefined)).toBe(OPEN_FAILED_LINE);
  });
});
