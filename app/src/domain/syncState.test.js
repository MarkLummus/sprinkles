// The sync state's words, as tables (Phase 17, SYNC-05). Pure: runs under Vitest's default node environment,
// importing no store, no component and no framework.
import { describe, it, expect } from 'vitest';
import { barLine } from './syncState.js';

describe('barLine, the lines a device sees before any sending exists', () => {
  it('says 3 changes waiting when 3 wait', () => {
    expect(barLine({ waiting: 3 })).toEqual({ state: 'waiting', first: '3 changes waiting', second: null });
  });

  it('says 1 change waiting for one', () => {
    expect(barLine({ waiting: 1 })).toEqual({ state: 'waiting', first: '1 change waiting', second: null });
  });

  it('says Up to date when nothing waits and nothing else is true', () => {
    expect(barLine({ waiting: 0 })).toEqual({ state: 'up-to-date', first: 'Up to date', second: null });
  });

  it('gives the count in full for 1, 2 and 1234', () => {
    expect(barLine({ waiting: 1 }).first).toBe('1 change waiting');
    expect(barLine({ waiting: 2 }).first).toBe('2 changes waiting');
    expect(barLine({ waiting: 1234 }).first).toBe('1234 changes waiting');
  });
});
