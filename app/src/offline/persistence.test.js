// Phase 15 (OFFL-03, D-09, D-10): the ask, the kept answer and the storage line's four states, in the node
// environment. The storage is stood in for by plain objects, so nothing here touches a browser.
import { describe, it, expect, beforeEach } from 'vitest';
import {
  askToKeepStorage,
  subscribeKeptAnswer,
  keptAnswerSnapshot,
  resetKeptAnswer,
  storageLineState,
} from './persistence.js';

// A storage whose persisted() answers from a list, one answer per call, and which records what was called.
function fakeStorage(answers, { withPersist = true } = {}) {
  const calls = [];
  const queue = [...answers];
  const storage = {
    calls,
    persisted: async () => {
      calls.push('persisted');
      return queue.length > 1 ? queue.shift() : queue[0];
    },
  };
  if (withPersist) {
    storage.persist = async () => {
      calls.push('persist');
      return true;
    };
  }
  return storage;
}

beforeEach(() => {
  resetKeptAnswer();
});

describe('askToKeepStorage', () => {
  it('starts with no answer', () => {
    expect(keptAnswerSnapshot()).toBe('awaiting');
  });

  it('reads persisted() first: true is granted and persist() is never called', async () => {
    const storage = fakeStorage([true]);
    await expect(askToKeepStorage(storage)).resolves.toBe('granted');
    expect(storage.calls).toEqual(['persisted']);
    expect(keptAnswerSnapshot()).toBe('granted');
  });

  it('asks when persisted() is false, then reads again: persisted false then true is granted', async () => {
    const storage = fakeStorage([false, true]);
    await expect(askToKeepStorage(storage)).resolves.toBe('granted');
    expect(storage.calls).toEqual(['persisted', 'persist', 'persisted']);
  });

  it('is not-granted when persisted() is false before and after the ask', async () => {
    const storage = fakeStorage([false, false]);
    await expect(askToKeepStorage(storage)).resolves.toBe('not-granted');
    expect(storage.calls).toEqual(['persisted', 'persist', 'persisted']);
    expect(keptAnswerSnapshot()).toBe('not-granted');
  });

  it('keeps a readable answer when there is no persist(): false is not-granted', async () => {
    const storage = fakeStorage([false], { withPersist: false });
    await expect(askToKeepStorage(storage)).resolves.toBe('not-granted');
    expect(storage.calls).toEqual(['persisted']);
  });

  it('keeps a readable answer when there is no persist(): true is granted', async () => {
    const storage = fakeStorage([true], { withPersist: false });
    await expect(askToKeepStorage(storage)).resolves.toBe('granted');
  });

  it('is no-answer when there is no storage', async () => {
    await expect(askToKeepStorage(undefined)).resolves.toBe('no-answer');
    expect(keptAnswerSnapshot()).toBe('no-answer');
  });

  it('is no-answer when persisted() is missing', async () => {
    await expect(askToKeepStorage({ persist: async () => true })).resolves.toBe('no-answer');
    resetKeptAnswer();
    await expect(askToKeepStorage({})).resolves.toBe('no-answer');
  });

  it('is no-answer, and never rejects, when persisted() throws', async () => {
    const storage = {
      persisted: async () => {
        throw new Error('SecurityError');
      },
      persist: async () => true,
    };
    await expect(askToKeepStorage(storage)).resolves.toBe('no-answer');
  });

  it('is no-answer, and never rejects, when persist() throws', async () => {
    const storage = {
      persisted: async () => false,
      persist: async () => {
        throw new Error('NotAllowedError');
      },
    };
    await expect(askToKeepStorage(storage)).resolves.toBe('no-answer');
  });

  it('is no-answer when persisted() throws synchronously', async () => {
    const storage = {
      persisted: () => {
        throw new Error('sync');
      },
    };
    await expect(askToKeepStorage(storage)).resolves.toBe('no-answer');
  });

  it('is no-answer when there is no navigator at all (the node environment)', async () => {
    await expect(askToKeepStorage()).resolves.toBe('no-answer');
  });

  it('calls a subscriber once per change, and not after it unsubscribes', async () => {
    let calls = 0;
    const unsubscribe = subscribeKeptAnswer(() => {
      calls += 1;
    });
    await askToKeepStorage(fakeStorage([true]));
    expect(calls).toBe(1);
    await askToKeepStorage(fakeStorage([true]));
    expect(calls).toBe(1);
    await askToKeepStorage(fakeStorage([false, false]));
    expect(calls).toBe(2);
    unsubscribe();
    await askToKeepStorage(fakeStorage([true]));
    expect(calls).toBe(2);
  });
});

describe('storageLineState', () => {
  it('shows nothing while the first answer is awaited, whatever the device is', () => {
    expect(storageLineState('awaiting', false)).toBeNull();
    expect(storageLineState('awaiting', true)).toBeNull();
  });

  it('says no-answer even in a Safari tab', () => {
    expect(storageLineState('no-answer', false)).toBe('no-answer');
    expect(storageLineState('no-answer', true)).toBe('no-answer');
  });

  it('says the Safari words in a Safari tab, whether persisted() was granted or not', () => {
    expect(storageLineState('granted', true)).toBe('safari');
    expect(storageLineState('not-granted', true)).toBe('safari');
  });

  it('says yes only outside a Safari tab and granted; otherwise not promised', () => {
    expect(storageLineState('granted', false)).toBe('yes');
    expect(storageLineState('not-granted', false)).toBe('not-promised');
  });
});
