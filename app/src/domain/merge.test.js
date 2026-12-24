// The store's clash rule (Phase 17, CLASH-01 to CLASH-03): decideChange, mergeBatch and
// sendOrder as a table, one named test per row of the research decision table. Runs under
// Vitest's default node environment: pure functions, no store, no component, no framework.
import { describe, it, expect } from 'vitest';
import { oliveOilRecipe, oliveOilVersion } from '../data/olive-oil.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { UNSAFE_KEYS } from '../store/seedTables.js';
import { createBatch } from './batch.js';
import { BATCH_PARTS, UNSAFE_NAMES, decideChange, mergeBatch, sendOrder } from './merge.js';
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

// ---------------------------------------------------------------------------------------
// Task 2: every row of the decision table, the batch merge by part, the checks, the order.
// ---------------------------------------------------------------------------------------

const PROTO_MAP = () => JSON.parse('{"__proto__":[1]}');

// Links for a batch whose version the store holds at rev 4.
function batchLinks(overrides = {}) {
  return { version: { rev: 4, body: VERSION }, versionLocked: false, keptLate: [], ...overrides };
}

// Links for a version: nothing locks it, its recipe and parent are there, no code is taken.
function versionLinks(overrides = {}) {
  return { locked: null, codes: new Map(), recipe: true, parent: true, ...overrides };
}

const BASE = makeBatch('b1', undefined, TASTING);
const withChurn = (batch, note, changed) => ({ ...batch, churn: { ...batch.churn, nextTimeNote: note }, ...(changed ? { changed } : {}) });
const withTasting = (batch, note, changed) => ({ ...batch, tasting: { ...batch.tasting, note }, ...(changed ? { changed } : {}) });

function decideBatch(incoming, current, { base = BASE, baseRev = 1, links = batchLinks(), madeFrom } = {}) {
  return decideChange({
    change: change('batches', incoming, { baseRev, base, madeFrom }),
    current: current === null ? null : stored(current, 2),
    links,
  });
}

describe('mergeBatch: a batch merged by part (D-01, D-02, CLASH-02)', () => {
  it('has the two parts churn and tasting', () => {
    expect(BATCH_PARTS).toEqual(['churn', 'tasting']);
  });

  it('takes the part only the device changed and leaves the part only the store changed', () => {
    const current = withChurn(BASE, 'store note', '2026-08-05T00:00:00.000Z');
    const incoming = withTasting(BASE, 'device note', '2026-08-06T00:00:00.000Z');
    const result = mergeBatch({ base: BASE, current, incoming });
    expect(result.body.churn).toEqual(current.churn);
    expect(result.body.tasting).toEqual(incoming.tasting);
    expect(result.took).toEqual(['tasting']);
    expect(result.clashed).toEqual([]);
  });

  it('takes the incoming changed when a part is taken, and keeps the stored changed otherwise (A12)', () => {
    const current = { ...BASE, changed: '2026-08-05T00:00:00.000Z' };
    const taken = mergeBatch({ base: BASE, current, incoming: { ...withTasting(BASE, 'x'), changed: '2026-08-06T00:00:00.000Z' } });
    expect(taken.body.changed).toBe('2026-08-06T00:00:00.000Z');
    const notTaken = mergeBatch({ base: BASE, current, incoming: { ...BASE, changed: '2026-08-09T00:00:00.000Z' } });
    expect(notTaken.took).toEqual([]);
    expect(notTaken.body.changed).toBe('2026-08-05T00:00:00.000Z');
  });

  it('counts every part that differs from the store as changed on both sides when there is no base (C28)', () => {
    const current = withTasting(BASE, 'store note');
    const incoming = withTasting(BASE, 'device note');
    const result = mergeBatch({ base: null, current, incoming });
    expect(result.clashed).toEqual(['tasting']);
    expect(result.body.tasting).toEqual(incoming.tasting);
  });

  it('does not change what it was given', () => {
    const current = withChurn(BASE, 'store note');
    const incoming = withTasting(BASE, 'device note');
    const before = structuredClone({ current, incoming });
    mergeBatch({ base: BASE, current, incoming });
    expect({ current, incoming }).toEqual(before);
  });
});

describe('decideChange: a batch the store holds', () => {
  it('merges: the device changed only the tasting, the store only the churn (D-01, D-02, CLASH-02)', () => {
    const current = withChurn(BASE, 'store note', '2026-08-05T00:00:00.000Z');
    const incoming = withTasting(BASE, 'device note', '2026-08-06T00:00:00.000Z');
    const result = decideBatch(incoming, current);
    expect(result.outcome).toBe('merged');
    expect(result.write).toBe(true);
    expect(result.body.churn).toEqual(current.churn);
    expect(result.body.tasting).toEqual(incoming.tasting);
    expect(result.keep).toBeNull();
    expect(result.restore).toBeNull();
  });

  it('clashes when both changed the tasting with different content: the incoming wins, the stored body is kept (D-04)', () => {
    const current = withTasting(BASE, 'store note');
    const incoming = withTasting(BASE, 'device note');
    const result = decideBatch(incoming, current);
    expect(result.outcome).toBe('clash');
    expect(result.write).toBe(true);
    expect(result.body.tasting).toEqual(incoming.tasting);
    expect(result.keep).toEqual({ why: 'clash', lock: null, body: current });
  });

  it('is not a clash when both changed the tasting to equal content', () => {
    const current = withTasting(BASE, 'same note', '2026-08-05T00:00:00.000Z');
    const incoming = withTasting(BASE, 'same note', '2026-08-06T00:00:00.000Z');
    const result = decideBatch(incoming, current);
    expect(result.outcome).toBe('same');
    expect(result.write).toBe(false);
    expect(result.keep).toBeNull();
    expect(result.body).toEqual(current);
  });

  it("leaves the store's newer tasting when a Correct rewrote both blocks but changed only the churn (D-02, Pitfall 7)", () => {
    const current = withTasting(BASE, 'newer tasting elsewhere');
    const incoming = withChurn(BASE, 'corrected churn');
    const result = decideBatch(incoming, current);
    expect(result.outcome).toBe('merged');
    expect(result.body.tasting).toEqual(current.tasting);
    expect(result.body.churn).toEqual(incoming.churn);
    expect(result.keep).toBeNull();
  });

  it("answers the stored body held after a clash in which the store keeps its other part (K07)", () => {
    const current = { ...withChurn(withTasting(BASE, 'store tasting'), 'store churn') };
    const incoming = withTasting(BASE, 'device tasting');
    const result = decideBatch(incoming, current);
    expect(result.outcome).toBe('clash');
    expect(result.body.churn).toEqual(current.churn);
    expect(result.body.tasting).toEqual(incoming.tasting);
    expect(result.body).not.toEqual(incoming);
    expect(result.keep.body).toEqual(current);
  });

  it("keeps the store's part when the base differs from the store only in that part, at baseRev equal to the rev (K36)", () => {
    const current = withChurn(BASE, 'store churn');
    const base = withChurn(BASE, 'older churn');
    const incoming = { ...withTasting(BASE, 'device tasting'), churn: base.churn };
    const result = decideChange({
      change: change('batches', incoming, { baseRev: 2, base }),
      current: stored(current, 2),
      links: batchLinks(),
    });
    expect(result.outcome).toBe('merged');
    expect(result.body.churn).toEqual(current.churn);
    expect(result.body.tasting).toEqual(incoming.tasting);
    expect(result.keep).toBeNull();
  });

  it('counts every differing part as changed on both sides when baseRev is above 0 and base is null (C28)', () => {
    const current = withTasting(BASE, 'store note');
    const incoming = withTasting(BASE, 'device note');
    const result = decideChange({
      change: change('batches', incoming, { baseRev: 3, base: null }),
      current: stored(current, 3),
      links: batchLinks(),
    });
    expect(result.outcome).toBe('clash');
    expect(result.body.tasting).toEqual(incoming.tasting);
    expect(result.keep).toEqual({ why: 'clash', lock: null, body: current });
  });

  it('applies a batch whole when the store changed nothing since the base', () => {
    const incoming = withTasting(BASE, 'device note', '2026-08-06T00:00:00.000Z');
    const result = decideBatch(incoming, BASE, { baseRev: 2 });
    expect(result.outcome).toBe('applied');
    expect(result.body).toEqual(incoming);
  });

  it('never restores or keeps its version from madeFrom (C27)', () => {
    const incoming = withTasting(BASE, 'device note');
    const madeFrom = { versionId: VERSION.id, body: { ...VERSION, versionLabel: 'another body' } };
    const result = decideBatch(incoming, BASE, { baseRev: 2, madeFrom });
    expect(result.outcome).toBe('applied');
    expect(result.restore).toBeNull();
    expect(result.keep).toBeNull();
  });

  it('refuses a changed id, versionId, recordedAt, snapshot or schemaVersion with reason fixed', () => {
    const changes = {
      versionId: 'other-version',
      recordedAt: '2027-01-01T00:00:00.000Z',
      snapshot: { ...BASE.snapshot, versionLabel: 'changed' },
      schemaVersion: BASE.schemaVersion + 1,
    };
    for (const [field, value] of Object.entries(changes)) {
      const result = decideBatch({ ...BASE, [field]: value }, BASE);
      expect(result.outcome, field).toBe('refused');
      expect(result.reason, field).toBe('fixed');
      expect(result.write).toBe(false);
      expect(result.body).toEqual(BASE);
      expect(result.keep).toBeNull();
    }
  });

  it("refuses a body whose id is not the change's id with reason id", () => {
    const result = decideChange({ change: change('batches', { ...BASE, id: 'other' }, { id: BASE.id }), current: stored(BASE), links: batchLinks() });
    expect(result.outcome).toBe('refused');
    expect(result.reason).toBe('id');
  });

  it('refuses a row id named __proto__ inside asMade or stepChanges with reason unsafe, and moves no prototype', () => {
    const inAsMade = { ...BASE, churn: { ...BASE.churn, asMade: PROTO_MAP() } };
    const inSteps = { ...BASE, churn: { ...BASE.churn, stepChanges: PROTO_MAP() } };
    for (const body of [inAsMade, inSteps]) {
      const result = decideBatch(body, BASE);
      expect(result.outcome).toBe('refused');
      expect(result.reason).toBe('unsafe');
      expect(result.write).toBe(false);
    }
    expect(Object.getPrototypeOf({})).toBe(Object.prototype);
    expect({}.length).toBeUndefined();
    expect(Object.keys(Object.prototype)).toEqual([]);
  });

  it('refuses a batch whose version is not there with reason version', () => {
    const result = decideBatch(BASE, null, { baseRev: 0, links: batchLinks({ version: null }) });
    expect(result.outcome).toBe('refused');
    expect(result.reason).toBe('version');
    expect(result.body).toBeNull();
  });
});

describe('decideChange: a new batch and the version it was made from (D-03, D-11, D-17)', () => {
  const MADE_FROM = { versionId: VERSION.id, body: VERSION };
  const LATE_EDIT = { ...VERSION, versionLabel: 'edited late' };

  it('applies a new batch whose madeFrom body equals the stored version, restoring nothing', () => {
    const result = decideBatch(BASE, null, { baseRev: 0, madeFrom: MADE_FROM });
    expect(result.outcome).toBe('applied');
    expect(result.write).toBe(true);
    expect(result.body).toEqual(BASE);
    expect(result.restore).toBeNull();
    expect(result.keep).toBeNull();
  });

  it('applies a new batch with no madeFrom', () => {
    const result = decideBatch(BASE, null, { baseRev: 0 });
    expect(result.outcome).toBe('applied');
    expect(result.restore).toBeNull();
  });

  it('sets an unlocked version back to the madeFrom body and keeps the body it held, as late (D-11)', () => {
    const result = decideBatch(BASE, null, {
      baseRev: 0,
      madeFrom: MADE_FROM,
      links: batchLinks({ version: { rev: 4, body: LATE_EDIT } }),
    });
    expect(result.outcome).toBe('applied');
    expect(result.write).toBe(true);
    expect(result.keep).toBeNull();
    expect(result.restore).toEqual({
      id: VERSION.id,
      body: VERSION,
      expectedRev: 4,
      keep: { why: 'late', lock: 'batch', body: LATE_EDIT },
    });
  });

  it('applies the batch over a version an earlier batch or a child already locked, keeping the madeFrom body as late (D-17)', () => {
    const result = decideBatch(BASE, null, {
      baseRev: 0,
      madeFrom: MADE_FROM,
      links: batchLinks({ version: { rev: 4, body: LATE_EDIT }, versionLocked: true }),
    });
    expect(result.outcome).toBe('applied');
    expect(result.restore).toBeNull();
    expect(result.keep).toEqual({ why: 'late', lock: 'batch', tbl: 'versions', id: VERSION.id, body: VERSION });
  });

  it('keeps nothing when an equal late copy of that version is already kept (D-17)', () => {
    const result = decideBatch(BASE, null, {
      baseRev: 0,
      madeFrom: MADE_FROM,
      links: batchLinks({ version: { rev: 4, body: LATE_EDIT }, versionLocked: true, keptLate: [{ ...VERSION }] }),
    });
    expect(result.outcome).toBe('applied');
    expect(result.restore).toBeNull();
    expect(result.keep).toBeNull();
  });

  it('applies two new batches for one version, each with its own id, as two creates whatever their churn dates (D-03)', () => {
    const first = makeBatch('b-first');
    const second = makeBatch('b-second');
    const one = decideBatch(first, null, { baseRev: 0 });
    const two = decideBatch(second, null, { baseRev: 0 });
    for (const result of [one, two]) {
      expect(result.outcome).toBe('applied');
      expect(result.keep).toBeNull();
      expect(result.restore).toBeNull();
    }
    expect(first.churn.churnDate).toBe(second.churn.churnDate);
  });

  it('refuses a madeFrom that is an array, names another version, has a body that is not an object or carries __proto__ (K06)', () => {
    const cases = [
      [],
      { versionId: 'other-version', body: VERSION },
      { versionId: VERSION.id, body: 'text' },
      { versionId: VERSION.id, body: [VERSION] },
      { versionId: VERSION.id, body: { ...VERSION, rows: PROTO_MAP() } },
    ];
    for (const madeFrom of cases) {
      const result = decideBatch(BASE, null, { baseRev: 0, madeFrom });
      expect(result.outcome, JSON.stringify(madeFrom)).toBe('refused');
      expect(result.reason).toBe('madefrom');
      expect(result.write).toBe(false);
      expect(result.keep).toBeNull();
      expect(result.restore).toBeNull();
    }
  });
});

describe('decideChange: a new version and the parent it was made from (D-11, D-12, D-17)', () => {
  const PARENT = { ...VERSION, versionLabel: 'as the maker saw it' };
  const EDITED = { ...PARENT, versionLabel: 'saved over elsewhere' };
  const CHILD = { ...VERSION, id: 'child-1', sheetCode: 'A2', parentVersionId: PARENT.id, parentVersionLabel: PARENT.versionLabel };
  const MADE_FROM = { versionId: PARENT.id, body: PARENT };
  // Links for a new version whose parent the store holds at rev 4.
  const childLinks = (overrides = {}) => versionLinks({ version: { rev: 4, body: PARENT }, versionLocked: false, keptLate: [], ...overrides });
  const decideChild = ({ body = CHILD, madeFrom = MADE_FROM, links = childLinks(), current = null, baseRev = 0 } = {}) =>
    decideChange({ change: change('versions', body, { baseRev, madeFrom }), current, links });

  it('guard: applies it and touches nothing when the store holds the parent it was made from', () => {
    expect(decideChild()).toEqual({ outcome: 'applied', write: true, body: CHILD, keep: null, restore: null, reason: null });
  });

  it('sets an unlocked parent back to the body it was made from and keeps the body it held, as late (D-11)', () => {
    const result = decideChild({ links: childLinks({ version: { rev: 4, body: EDITED } }) });
    expect(result).toMatchObject({ outcome: 'applied', write: true, keep: null });
    expect(result.body).toEqual(CHILD);
    expect(result.restore).toEqual({ id: PARENT.id, body: PARENT, expectedRev: 4, keep: { why: 'late', lock: 'child', body: EDITED } });
  });

  it('lands over a parent a batch or another version already locked, keeping the body it was made from (D-17)', () => {
    const result = decideChild({ links: childLinks({ version: { rev: 4, body: EDITED }, versionLocked: true }) });
    expect(result).toMatchObject({ outcome: 'applied', write: true, restore: null });
    expect(result.keep).toEqual({ why: 'late', lock: 'child', tbl: 'versions', id: PARENT.id, body: PARENT });
  });

  it('guard: keeps nothing when an equal late copy of the parent is already kept (D-17)', () => {
    const result = decideChild({ links: childLinks({ version: { rev: 4, body: EDITED }, versionLocked: true, keptLate: [{ ...PARENT }] }) });
    expect(result).toMatchObject({ outcome: 'applied', keep: null, restore: null });
  });

  it('guard: is only applied when it names no madeFrom, as a device on an earlier build sends it', () => {
    for (const madeFrom of [undefined, null]) {
      const result = decideChange({ change: change('versions', CHILD, { baseRev: 0, madeFrom }), current: null, links: childLinks({ version: { rev: 4, body: EDITED } }) });
      expect(result).toMatchObject({ outcome: 'applied', keep: null, restore: null });
    }
  });

  it('guard: a change to a version the store already holds never moves its parent, whatever it names', () => {
    const result = decideChild({ body: { ...CHILD, versionLabel: 'renamed' }, current: stored(CHILD, 1), baseRev: 1, links: childLinks({ version: { rev: 4, body: EDITED } }) });
    expect(result).toMatchObject({ outcome: 'applied', keep: null, restore: null });
  });

  it('refuses a madeFrom that names another version, has no object body or carries __proto__ (K06)', () => {
    for (const madeFrom of [[], { versionId: 'other', body: PARENT }, { versionId: PARENT.id, body: 'text' }, { versionId: PARENT.id, body: { ...PARENT, rows: PROTO_MAP() } }]) {
      expect(decideChild({ madeFrom }), JSON.stringify(madeFrom)).toMatchObject({ outcome: 'refused', reason: 'madefrom', write: false, keep: null, restore: null });
    }
  });
});

describe('decideChange: a recipe or a version is one part (D-09)', () => {
  it('clashes on a stale base with different content: the incoming wins and the stored body is kept', () => {
    const current = { ...RECIPE, name: 'Store name' };
    const incoming = { ...RECIPE, name: 'Device name' };
    const result = decideChange({ change: change('recipes', incoming, { baseRev: 1 }), current: stored(current, 2), links: {} });
    expect(result.outcome).toBe('clash');
    expect(result.write).toBe(true);
    expect(result.body).toEqual(incoming);
    expect(result.keep).toEqual({ why: 'clash', lock: null, body: current });
  });

  it('clashes the same way for a version that nothing locks', () => {
    const current = { ...VERSION, versionLabel: 'store label' };
    const incoming = { ...VERSION, versionLabel: 'device label' };
    const result = decideChange({ change: change('versions', incoming, { baseRev: 1 }), current: stored(current, 2), links: versionLinks() });
    expect(result.outcome).toBe('clash');
    expect(result.body).toEqual(incoming);
    expect(result.keep).toEqual({ why: 'clash', lock: null, body: current });
  });

  it('takes the clash path for baseRev 0 against a record the store holds, never an error (Pitfall 14)', () => {
    const current = { ...RECIPE, name: 'Store name' };
    const incoming = { ...RECIPE, name: 'Device name' };
    const result = decideChange({ change: change('recipes', incoming, { baseRev: 0 }), current: stored(current, 2), links: {} });
    expect(result.outcome).toBe('clash');
    expect(result.keep).toEqual({ why: 'clash', lock: null, body: current });
    const equal = decideChange({ change: change('recipes', current, { baseRev: 0 }), current: stored(current, 2), links: {} });
    expect(equal.outcome).toBe('same');
  });

  it('applies a sent record the store does not hold even with a base rev above 0', () => {
    const result = decideChange({ change: change('recipes', RECIPE, { baseRev: 5 }), current: null, links: {} });
    expect(result.outcome).toBe('applied');
    expect(result.write).toBe(true);
  });

  it('decides two records with one id in different tables separately', () => {
    const recipe = { id: 'shared-id', name: 'Recipe' };
    const version = { ...VERSION, id: 'shared-id' };
    const a = decideChange({ change: change('recipes', recipe, { baseRev: 0 }), current: null, links: {} });
    const b = decideChange({ change: change('versions', version, { baseRev: 3 }), current: stored(version, 3), links: versionLinks() });
    expect(a.outcome).toBe('applied');
    expect(b.outcome).toBe('same');
  });
});

describe('decideChange: a version with a batch or a child is locked (CLASH-03)', () => {
  const edit = { ...VERSION, versionLabel: 'edited' };

  it("answers late for an edit that differs from a locked version: nothing is written and the edit is kept", () => {
    for (const lock of ['batch', 'child']) {
      const result = decideChange({
        change: change('versions', edit, { baseRev: 1 }),
        current: stored(VERSION, 2),
        links: versionLinks({ locked: lock }),
      });
      expect(result.outcome, lock).toBe('late');
      expect(result.write).toBe(false);
      expect(result.body).toEqual(VERSION);
      expect(result.keep).toEqual({ why: 'late', lock, body: edit });
      expect(result.restore).toBeNull();
    }
  });

  it('runs the locked check before the rev rows: baseRev equal to current.rev is late too (N1)', () => {
    const result = decideChange({
      change: change('versions', edit, { baseRev: 2 }),
      current: stored(VERSION, 2),
      links: versionLinks({ locked: 'batch' }),
    });
    expect(result.outcome).toBe('late');
    expect(result.write).toBe(false);
    expect(result.keep).toEqual({ why: 'late', lock: 'batch', body: edit });
  });

  it('answers same and keeps nothing for an edit equal to the locked version', () => {
    const result = decideChange({
      change: change('versions', { ...VERSION }, { baseRev: 1 }),
      current: stored(VERSION, 2),
      links: versionLinks({ locked: 'batch' }),
    });
    expect(result.outcome).toBe('same');
    expect(result.keep).toBeNull();
  });

  it('applies an edit to a version with no batch and no child (edge CLASH-03 empty)', () => {
    const result = decideChange({
      change: change('versions', edit, { baseRev: 2 }),
      current: stored(VERSION, 2),
      links: versionLinks({ locked: null }),
    });
    expect(result.outcome).toBe('applied');
    expect(result.write).toBe(true);
    expect(result.body).toEqual(edit);
  });
});

describe('decideChange: the checks on a version', () => {
  const NEW = { ...VERSION, id: 'v-new', sheetCode: 'B2' };

  it('refuses a new version whose sheetCode another version already holds, and accepts it for its own id', () => {
    const taken = decideChange({
      change: change('versions', NEW, { baseRev: 0 }),
      current: null,
      links: versionLinks({ codes: new Map([['B2', 'someone-else']]) }),
    });
    expect(taken.outcome).toBe('refused');
    expect(taken.reason).toBe('sheetcode');
    const own = decideChange({
      change: change('versions', NEW, { baseRev: 0 }),
      current: null,
      links: versionLinks({ codes: new Map([['B2', 'v-new']]) }),
    });
    expect(own.outcome).toBe('applied');
  });

  it('refuses a change to recipeId, sheetCode, parentVersionId, parentVersionLabel or createdAt with reason fixed (K02, K03)', () => {
    const changes = {
      recipeId: 'another-recipe',
      sheetCode: 'Z9',
      parentVersionId: 'another-parent',
      parentVersionLabel: 'another label',
      createdAt: '2027-01-01T00:00:00.000Z',
    };
    for (const [field, value] of Object.entries(changes)) {
      const result = decideChange({
        change: change('versions', { ...VERSION, [field]: value }, { baseRev: 2 }),
        current: stored(VERSION, 2),
        links: versionLinks(),
      });
      expect(result.outcome, field).toBe('refused');
      expect(result.reason, field).toBe('fixed');
      expect(result.write).toBe(false);
      expect(result.body).toEqual(VERSION);
    }
  });

  it('refuses a new version whose recipe is not there (recipe) or whose parent is not there (parent) (K04)', () => {
    const noRecipe = decideChange({ change: change('versions', NEW, { baseRev: 0 }), current: null, links: versionLinks({ recipe: false }) });
    expect(noRecipe.outcome).toBe('refused');
    expect(noRecipe.reason).toBe('recipe');
    expect(noRecipe.body).toBeNull();
    const noParent = decideChange({ change: change('versions', NEW, { baseRev: 0 }), current: null, links: versionLinks({ parent: false }) });
    expect(noParent.outcome).toBe('refused');
    expect(noParent.reason).toBe('parent');
  });

  it('applies two new child versions of one parent as two creates (D-12)', () => {
    const parent = VERSION.id;
    const one = { ...VERSION, id: 'child-1', sheetCode: 'C1', parentVersionId: parent, parentVersionLabel: 'one' };
    const two = { ...VERSION, id: 'child-2', sheetCode: 'C2', parentVersionId: parent, parentVersionLabel: 'two' };
    for (const body of [one, two]) {
      const result = decideChange({ change: change('versions', body, { baseRev: 0 }), current: null, links: versionLinks() });
      expect(result.outcome).toBe('applied');
      expect(result.keep).toBeNull();
    }
  });
});

describe('decideChange: refusals before any merge', () => {
  const decide = (overrides, current = null) =>
    decideChange({ change: { ...change('recipes', RECIPE, { baseRev: 0 }), ...overrides }, current, links: {} });

  it('refuses a table outside recipes, versions and batches', () => {
    const result = decide({ tbl: 'notes' });
    expect(result.outcome).toBe('refused');
    expect(result.reason).toBe('tbl');
    expect(result.write).toBe(false);
  });

  it("refuses an id that is empty, over 200 characters, not a string or not the body's id", () => {
    expect(decide({ id: '' }).reason).toBe('id');
    expect(decide({ id: 'x'.repeat(201), body: { ...RECIPE, id: 'x'.repeat(201) } }).reason).toBe('id');
    expect(decide({ id: 7, body: { ...RECIPE, id: 7 } }).reason).toBe('id');
    expect(decide({ id: 'other' }).reason).toBe('id');
    expect(decide({ id: 'x'.repeat(200), body: { ...RECIPE, id: 'x'.repeat(200) } }).outcome).toBe('applied');
  });

  it('refuses a body that is not a plain object', () => {
    expect(decide({ body: [RECIPE] }).reason).toBe('shape');
    expect(decide({ body: null }).reason).toBe('shape');
    expect(decide({ body: 'text' }).reason).toBe('shape');
  });

  it('refuses a body of more than 2,000,000 bytes', () => {
    expect(decide({ size: 2000001 }).reason).toBe('toolarge');
    expect(decide({ size: 2000000 }).outcome).toBe('applied');
  });

  it('refuses any own key in UNSAFE_NAMES anywhere in the body, and answers the stored body', () => {
    const body = { ...RECIPE, deep: [{ inner: JSON.parse('{"constructor":1}') }] };
    const current = stored(RECIPE, 2);
    const result = decide({ body, baseRev: 2 }, current);
    expect(result.outcome).toBe('refused');
    expect(result.reason).toBe('unsafe');
    expect(result.body).toEqual(RECIPE);
  });

  it('pins UNSAFE_NAMES equal to the store\'s UNSAFE_KEYS', () => {
    expect(new Set(UNSAFE_NAMES)).toEqual(UNSAFE_KEYS);
  });
});

describe('decideChange: no clock decides (prohibition) and the rule is pure (edge CLASH-01 idempotency)', () => {
  it('lets the incoming win a clash whichever of the two changed stamps is older', () => {
    const older = '2026-01-01T00:00:00.000Z';
    const newer = '2026-12-31T00:00:00.000Z';
    for (const [stampIncoming, stampStored] of [[older, newer], [newer, older]]) {
      const current = { ...withTasting(BASE, 'store note'), changed: stampStored };
      const incoming = { ...withTasting(BASE, 'device note'), changed: stampIncoming };
      const result = decideBatch(incoming, current);
      expect(result.outcome).toBe('clash');
      expect(result.body.tasting).toEqual(incoming.tasting);
    }
  });

  it('gives the same decision for the same inputs and changes none of them', () => {
    const current = withChurn(BASE, 'store note');
    const incoming = withTasting(BASE, 'device note');
    const input = { change: change('batches', incoming, { baseRev: 1, base: BASE }), current: stored(current, 2), links: batchLinks() };
    const before = structuredClone(input);
    const first = decideChange(input);
    const second = decideChange(input);
    expect(second).toEqual(first);
    expect(input).toEqual(before);
  });
});

describe('sendOrder (SYNC-03, research Pitfall 5)', () => {
  const rec = (id) => change('recipes', { id }, { baseRev: 0 });
  const edit = (id) => change('versions', { id, parentVersionId: null }, { baseRev: 2 });
  const fresh = (id, parent = null) => change('versions', { id, parentVersionId: parent }, { baseRev: 0 });
  const batch = (id) => change('batches', { id }, { baseRev: 0 });
  const ids = (list) => list.map((item) => item.id);

  it('puts recipes, then edits to stored versions, then new versions parent first, then batches', () => {
    const order = sendOrder([batch('b1'), fresh('vc', 'vb'), rec('r1'), fresh('vb', 'va'), edit('va')]);
    expect(ids(order)).toEqual(['r1', 'va', 'vb', 'vc', 'b1']);
  });

  it('keeps the given order inside each group', () => {
    const order = sendOrder([batch('b2'), rec('r2'), edit('e2'), fresh('n2'), batch('b1'), rec('r1'), edit('e1'), fresh('n1')]);
    expect(ids(order)).toEqual(['r2', 'r1', 'e2', 'e1', 'n2', 'n1', 'b2', 'b1']);
  });

  it('orders a chain of three new versions whatever order they were listed in (C29)', () => {
    expect(ids(sendOrder([fresh('vc', 'vb'), fresh('vb', 'va'), fresh('va')]))).toEqual(['va', 'vb', 'vc']);
    expect(ids(sendOrder([fresh('vb', 'va'), fresh('va'), fresh('vc', 'vb')]))).toEqual(['va', 'vb', 'vc']);
    expect(ids(sendOrder([fresh('va'), fresh('vb', 'va'), fresh('vc', 'vb')]))).toEqual(['va', 'vb', 'vc']);
  });

  it('emits two new versions that name each other as parent in given order, without looping (C29)', () => {
    expect(ids(sendOrder([fresh('va', 'vb'), fresh('vb', 'va')]))).toEqual(['va', 'vb']);
    expect(ids(sendOrder([fresh('vx', 'vx')]))).toEqual(['vx']);
  });

  it('does not change the list it was given', () => {
    const input = [batch('b1'), rec('r1')];
    const before = [...input];
    sendOrder(input);
    expect(input).toEqual(before);
  });
});
