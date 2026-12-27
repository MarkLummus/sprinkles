import { describe, expect, it } from 'vitest';
import { fakeCentral, group, theStore } from './harness.js';

const H = { 'Content-Type': 'application/json', 'X-Sprinkles-Data-Version': '1' };
const R = group('standard-base').recipe;
const post = async (store, changes) => (await (await store('/api/changes', { method: 'POST', headers: H, body: JSON.stringify({ changes, clears: [] }) })).json()).results;
const change = (opKey, description, baseRev) => ({ opKey, tbl: 'recipes', id: R.id, baseRev, body: JSON.stringify({ ...R, description }) });

describe('what a key that is not made from the content changes', () => {
  it('a retry under a NEW key, after another browser wrote in between, overturns that browser', async () => {
    const store = fakeCentral();
    const first = await post(store, [change('k1', 'X from A', 1)]);        // A's send lands, the answer is lost
    const other = await post(store, [change('b1', 'Z from B', 2)]);        // B writes later, from A's X
    const retry = await post(store, [change('k2', 'X from A', 1)]);        // A tries again under another key
    const s = await theStore(store);
    console.log(JSON.stringify({ first: first[0].outcome, other: other[0].outcome, retry: retry[0].outcome, storeHolds: s.records.get(`recipes:${R.id}`).body.description, kept: [...s.kept.values()].map((k) => k.body.description) }));
    expect(retry[0].outcome).toBe('clash');
  });
  it('the same retry under the SAME key is answered from the log and B stands', async () => {
    const store = fakeCentral();
    await post(store, [change('k1', 'X from A', 1)]);
    await post(store, [change('b1', 'Z from B', 2)]);
    const retry = await post(store, [change('k1', 'X from A', 1)]);
    const s = await theStore(store);
    console.log(JSON.stringify({ retry: retry[0], storeHolds: s.records.get(`recipes:${R.id}`).body.description, kept: s.kept.size }));
    expect(s.records.get(`recipes:${R.id}`).body.description).toBe('Z from B');
  });
  it('one key used again with ANOTHER body is answered applied and the body is not stored', async () => {
    const store = fakeCentral();
    await post(store, [change('k1', 'X', 1)]);
    const again = await post(store, [change('k1', 'W, a different body', 2)]);
    const s = await theStore(store);
    console.log(JSON.stringify({ again: again[0], storeHolds: s.records.get(`recipes:${R.id}`).body.description }));
    expect(s.records.get(`recipes:${R.id}`).body.description).toBe('X');
  });
});
