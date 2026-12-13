// The waiting count (D-08): the device's records that differ from the base it
// last had from the central store. Key order does not matter; array order does.
import { describe, it, expect } from 'vitest';
import { countWaiting } from './waiting.js';

const bases = new Map([
  ['versions:v1', { id: 'v1', name: 'One', rows: [{ a: 1, b: 2 }, { a: 3 }] }],
  ['recipes:r1', { id: 'r1', name: 'Recipe' }],
]);

describe('countWaiting', () => {
  it('counts 0 for an empty device', () => {
    expect(countWaiting([], new Map())).toBe(0);
  });

  it('counts 0 for a record equal to its base, with its keys in another order', () => {
    const records = [{ tbl: 'versions', id: 'v1', body: { rows: [{ b: 2, a: 1 }, { a: 3 }], name: 'One', id: 'v1' } }];
    expect(countWaiting(records, bases)).toBe(0);
  });

  it('counts 1 for a record with a changed field', () => {
    const records = [{ tbl: 'recipes', id: 'r1', body: { id: 'r1', name: 'Renamed' } }];
    expect(countWaiting(records, bases)).toBe(1);
  });

  it('counts 1 for a record with no base', () => {
    const records = [{ tbl: 'batches', id: 'b1', body: { id: 'b1' } }];
    expect(countWaiting(records, bases)).toBe(1);
  });

  it('keeps array order: the same rows in another order count as a change', () => {
    const records = [{ tbl: 'versions', id: 'v1', body: { id: 'v1', name: 'One', rows: [{ a: 3 }, { a: 1, b: 2 }] } }];
    expect(countWaiting(records, bases)).toBe(1);
  });

  it('counts each waiting record once across the tables', () => {
    const records = [
      { tbl: 'recipes', id: 'r1', body: { id: 'r1', name: 'Recipe' } },
      { tbl: 'versions', id: 'v1', body: { id: 'v1', name: 'Changed', rows: [] } },
      { tbl: 'batches', id: 'b1', body: { id: 'b1' } },
    ];
    expect(countWaiting(records, bases)).toBe(2);
  });
});
