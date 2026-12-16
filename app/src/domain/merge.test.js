// The store's clash rule (Phase 17, CLASH-01 to CLASH-03): decideChange, mergeBatch and
// sendOrder as a table, one named test per row of the research decision table. Runs under
// Vitest's default node environment: pure functions, no store, no component, no framework.
import { describe, it, expect } from 'vitest';
import { oliveOilRecipe, oliveOilVersion } from '../data/olive-oil.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { UNSAFE_KEYS } from '../store/seedTables.js';
import { createBatch } from './batch.js';
import { decideChange } from './merge.js';
import * as firstVersion from './firstVersion.js';
import * as canonicalModule from './canonical.js';

const RECIPE = structuredClone(oliveOilRecipe);
const VERSION = { ...structuredClone(oliveOilVersion), sheetCode: 'A1' };
const NOW = '2026-08-02T09:00:00.000Z';

function makeBatch(id, churn = { churnDate: '2026-08-02', asMade: { 'row-01': [383] } }, tasting = null) {
  return createBatch(VERSION, churn, tasting, { id, now: NOW, catalog: SEED_CATALOG });
}

const TASTING = { tastedDate: '2026-08-04', marks: { smooth: 4 }, note: 'Silky.' };

// A change as the device sends it.
function change(tbl, body, extra = {}) {
  return { tbl, id: body.id, baseRev: 1, body, size: JSON.stringify(body).length, base: null, madeFrom: undefined, ...extra };
}

function stored(body, rev = 1, seq = 1) {
  return { rev, seq, body };
}

describe('canonical.js (the move out of firstVersion.js)', () => {
  it('exports canonical, sameRecord and fingerprint, and firstVersion.js re-exports the last two as the same functions', () => {
    expect(typeof canonicalModule.canonical).toBe('function');
    expect(firstVersion.sameRecord).toBe(canonicalModule.sameRecord);
    expect(firstVersion.fingerprint).toBe(canonicalModule.fingerprint);
    expect(canonicalModule.sameRecord({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(canonicalModule.sameRecord({ a: 1 }, { a: '1' })).toBe(false);
  });
});

describe('decideChange: the three plain rows (Task 1)', () => {
  it('applies a record the store does not hold, sent with baseRev 0', () => {
    const result = decideChange({ change: change('recipes', RECIPE, { baseRev: 0 }), current: null, links: {} });
    expect(result).toEqual({ outcome: 'applied', write: true, body: RECIPE, keep: null, restore: null, reason: null });
  });

  it('applies a plain save sent against the current rev', () => {
    const edited = { ...RECIPE, name: 'Olive Oil, new name' };
    const result = decideChange({ change: change('recipes', edited, { baseRev: 3 }), current: stored(RECIPE, 3), links: {} });
    expect(result.outcome).toBe('applied');
    expect(result.write).toBe(true);
    expect(result.body).toEqual(edited);
    expect(result.keep).toBeNull();
    expect(result.restore).toBeNull();
  });

  it('answers same, writing nothing, for a body equal to the stored one at any base rev, key order aside', () => {
    const reordered = { description: RECIPE.description, name: RECIPE.name, id: RECIPE.id };
    for (const baseRev of [0, 1, 2, 7]) {
      const result = decideChange({ change: change('recipes', reordered, { baseRev }), current: stored(RECIPE, 3), links: {} });
      expect(result.outcome).toBe('same');
      expect(result.write).toBe(false);
      expect(result.body).toEqual(RECIPE);
      expect(result.keep).toBeNull();
    }
  });
});
