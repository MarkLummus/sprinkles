// The domain suite for firstVersion.js (Phase 11 STRUCT-04, D-03, D-06): who may
// edit a first version, and the record comparison and error the store's guarded
// writes share. Runs under Vitest's default node environment: it imports no
// store, no component and no framework.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { editStateFor, fingerprint, firstVersionRefusal, isEditableFirstVersion, keptDraftFits, keptEditBase, sameRecord, VersionChangedError } from './firstVersion.js';
import { blankCreateDraft, buildDraftRecord } from './draft.js';
import { draftFromVersion, editBase, editSeed } from './creationSave.js';
import { normalizeCreateDraft } from './creation.js';
import { normalizeAllocation } from './creationSteps.js';
import { penDraftFromVersion } from './penDraft.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { STYLE_ROWS } from '../data/styles.js';

function row(id, overrides = {}) {
  return { id, ingredientName: id, libraryId: 'wholeMilk', portions: [{ step: 1, grams: 100 }], removed: false, ...overrides };
}

function root(overrides = {}) {
  return { id: 'v1', recipeId: 'r1', parentVersionId: null, rows: [row('row-a'), row('row-b')], method: [], ...overrides };
}

describe('firstVersionRefusal (D-06, RESEARCH G-8)', () => {
  it('is null for a first version with no batch, no child and linked rows', () => {
    const version = root();
    expect(firstVersionRefusal({ version, versions: [version], batches: [] })).toBeNull();
  });

  it("is 'gone' when the version is not there", () => {
    expect(firstVersionRefusal({ version: undefined, versions: [], batches: [] })).toBe('gone');
  });

  it("is 'not-first' for a version with a parent", () => {
    const version = root({ parentVersionId: 'v0' });
    expect(firstVersionRefusal({ version, versions: [version], batches: [] })).toBe('not-first');
  });

  it("is 'has-batch' when a batch is stored for the version, and ignores another version's batch", () => {
    const version = root();
    expect(firstVersionRefusal({ version, versions: [version], batches: [{ id: 'b1', versionId: 'v1' }] })).toBe('has-batch');
    expect(firstVersionRefusal({ version, versions: [version], batches: [{ id: 'b2', versionId: 'other' }] })).toBeNull();
  });

  it("is 'has-child' when some version names it as its parent", () => {
    const version = root();
    const child = root({ id: 'v2', parentVersionId: 'v1' });
    expect(firstVersionRefusal({ version, versions: [version, child], batches: [] })).toBe('has-child');
  });

  it('checks the batch before the child', () => {
    const version = root();
    const child = root({ id: 'v2', parentVersionId: 'v1' });
    expect(firstVersionRefusal({ version, versions: [version, child], batches: [{ id: 'b1', versionId: 'v1' }] })).toBe('has-batch');
  });

  it("is 'unlinked-row' for an active row with no library link", () => {
    const version = root({ rows: [row('row-a'), row('row-b', { libraryId: null })] });
    expect(firstVersionRefusal({ version, versions: [version], batches: [] })).toBe('unlinked-row');
  });

  it('does not refuse for an unlinked row the pen struck, whole row or every line', () => {
    const struckRow = root({ rows: [row('row-a'), row('row-b', { libraryId: null, removed: true })] });
    expect(firstVersionRefusal({ version: struckRow, versions: [struckRow], batches: [] })).toBeNull();
    const struckLines = root({
      rows: [row('row-a'), row('row-b', { libraryId: null, portions: [{ step: 1, grams: 5, removed: true }] })],
    });
    expect(firstVersionRefusal({ version: struckLines, versions: [struckLines], batches: [] })).toBeNull();
  });
});

describe('isEditableFirstVersion', () => {
  it('is true exactly when there is no refusal', () => {
    const version = root();
    expect(isEditableFirstVersion({ version, versions: [version], batches: [] })).toBe(true);
    expect(isEditableFirstVersion({ version, versions: [version], batches: [{ id: 'b1', versionId: 'v1' }] })).toBe(false);
    expect(isEditableFirstVersion({ version: undefined, versions: [], batches: [] })).toBe(false);
  });
});

describe('sameRecord', () => {
  it('is true for two records equal by every leaf, whatever their key order', () => {
    const a = { id: 'v1', rows: [{ id: 'r', portions: [{ step: 1, grams: 5 }] }], authored: { beforeYouStart: [] } };
    const b = { authored: { beforeYouStart: [] }, rows: [{ portions: [{ grams: 5, step: 1 }], id: 'r' }], id: 'v1' };
    expect(sameRecord(a, b)).toBe(true);
  });

  it('is false when one leaf differs, a key is missing, or an array is reordered', () => {
    const a = { id: 'v1', rows: [{ id: 'r', grams: 5 }], tags: ['x', 'y'] };
    expect(sameRecord(a, { ...a, rows: [{ id: 'r', grams: 6 }] })).toBe(false);
    expect(sameRecord(a, { id: 'v1', rows: a.rows })).toBe(false);
    expect(sameRecord(a, { ...a, tags: ['y', 'x'] })).toBe(false);
  });

  it('tells a string from a number, null from a missing record, and a key holding undefined from an absent key', () => {
    expect(sameRecord({ n: '5' }, { n: 5 })).toBe(false);
    expect(sameRecord(null, undefined)).toBe(false);
    expect(sameRecord(undefined, { id: 'v1' })).toBe(false);
    expect(sameRecord({ a: undefined }, {})).toBe(false);
    expect(sameRecord(undefined, undefined)).toBe(true);
  });
});

describe('fingerprint (WR-02, 261115-htp)', () => {
  it('is the same string for two records equal by every leaf, whatever their key order', () => {
    const a = { id: 'v1', rows: [{ id: 'r', portions: [{ step: 1, grams: 5 }] }], authored: { beforeYouStart: [] } };
    const b = { authored: { beforeYouStart: [] }, rows: [{ portions: [{ grams: 5, step: 1 }], id: 'r' }], id: 'v1' };
    expect(fingerprint(a)).toBe(fingerprint(b));
  });

  it('differs for a leaf change, a string against a number, a reordered array and an undefined key against an absent one', () => {
    const a = { id: 'v1', rows: [{ id: 'r', grams: 5 }], tags: ['x', 'y'] };
    expect(fingerprint(a)).not.toBe(fingerprint({ ...a, rows: [{ id: 'r', grams: 6 }] }));
    expect(fingerprint({ n: '5' })).not.toBe(fingerprint({ n: 5 }));
    expect(fingerprint(a)).not.toBe(fingerprint({ ...a, tags: ['y', 'x'] }));
    expect(fingerprint({ a: undefined })).not.toBe(fingerprint({}));
  });

  it('is sixteen lowercase hex digits and stable across calls, undefined included', () => {
    expect(fingerprint({ id: 'v1' })).toMatch(/^[0-9a-f]{16}$/);
    expect(fingerprint(undefined)).toMatch(/^[0-9a-f]{16}$/);
    expect(fingerprint(undefined)).toBe(fingerprint(undefined));
  });
});

describe('VersionChangedError', () => {
  it("is an Error named 'VersionChangedError' carrying the version id and the reason", () => {
    const error = new VersionChangedError('v1', 'changed');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('VersionChangedError');
    expect(error.versionId).toBe('v1');
    expect(error.reason).toBe('changed');
  });
});

describe('firstVersion.js stays pure', () => {
  it('imports only sibling domain modules and reads no clock or random source', () => {
    const source = readFileSync(new URL('./firstVersion.js', import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    const specifiers = [...source.matchAll(/from\s+(['"])([^'"]+)\1/g)].map((match) => match[2]);
    for (const specifier of specifiers) expect(specifier).toMatch(/^\.\/[\w.-]+\.js$/);
    expect(source).not.toMatch(/\bnew Date\b|\bDate\.now\b|\bcrypto\b|\bMath\.random\b/);
  });
});

describe('editStateFor (D-04, D-06, D-23, RESEARCH G-1c)', () => {
  const recipe = { id: 'r1', name: 'Lemon' };
  const catalog = { styles: [] };
  const state = (args) => editStateFor({ recipe, catalog, ...args });
  const draftOf = (kind, versionId = 'v1') => {
    const record = buildDraftRecord({
      versionId,
      kind,
      payload: kind === 'edit' ? blankCreateDraft({ recipeId: 'r1', versionId, name: 'Lemon' }) : {},
      now: '2026-10-26T12:00:00.000Z',
    });
    return kind === 'edit' ? { ...record, ...editBase(editSeed(root(), recipe, []), root()) } : record;
  };

  it("is 'editable' for an eligible version with nothing kept on it", () => {
    const version = root();
    expect(state({ version, versions: [version], batches: [], drafts: [] })).toBe('editable');
    // A draft under another version’s id is not this version’s.
    expect(state({ version, versions: [version], batches: [], drafts: [draftOf('edit', 'other')] })).toBe('editable');
  });

  it("is 'editing' while an edit draft that fits is kept on it", () => {
    const version = root();
    expect(state({ version, versions: [version], batches: [], drafts: [draftOf('edit')] })).toBe('editing');
  });

  it('is null for a kept edit on a version that now has a batch or a child: it no longer fits (261224-r76)', () => {
    const version = root();
    const child = root({ id: 'v2', parentVersionId: 'v1' });
    expect(state({ version, versions: [version], batches: [{ id: 'b1', versionId: 'v1' }], drafts: [draftOf('edit')] })).toBeNull();
    expect(state({ version, versions: [version, child], batches: [], drafts: [draftOf('edit')] })).toBeNull();
  });

  it('is null when a pen’s draft is kept on it, whatever the pen', () => {
    const version = root();
    for (const kind of ['plan', 'record', 'amend']) {
      expect(state({ version, versions: [version], batches: [], drafts: [draftOf(kind)] })).toBeNull();
    }
  });

  it('is null for a version that is not eligible with no edit kept', () => {
    const version = root();
    expect(state({ version, versions: [version], batches: [{ id: 'b1', versionId: 'v1' }], drafts: [] })).toBeNull();
    expect(state({ version: undefined, versions: [], batches: [], drafts: [] })).toBeNull();
  });

  it('is null when the kept record under the id does not fit as an edit draft', () => {
    const version = root();
    const misfit = { ...draftOf('edit'), payload: { colour: 'red' } };
    expect(state({ version, versions: [version], batches: [], drafts: [misfit] })).toBeNull();
  });
});

// 261224-r76: one judge of whether a kept draft can still be opened.
describe('keptEditBase and keptDraftFits', () => {
  const group = seedRecipeGroups.find((g) => g.versions.some((v) => v.id === 'olive-oil-ice-cream-v1'));
  const recipe = group.recipe;
  const french = STYLE_ROWS.find((r) => r.name === 'French');
  const version = { ...group.versions[0], iceEd: { ...group.versions[0].iceEd, style: french.name } };
  const seedOf = (v, r, styles) => normalizeAllocation(normalizeCreateDraft(draftFromVersion(v, r, styles)));
  const seed = seedOf(version, recipe, STYLE_ROWS);
  const record = { ...buildDraftRecord({ versionId: version.id, kind: 'edit', payload: { ...seed, name: 'Typed' }, typedOn: seed, now: '2026-12-24T00:00:00.000Z' }), ...editBase(seed, version) };
  const WORDS = { name: recipe.name, description: seed.description };
  const here = (over = {}) => ({ version, recipe, versions: [version], batches: [], styles: STYLE_ROWS, ...over });
  const catalog = { ...SEED_CATALOG, styles: STYLE_ROWS };
  const batch = { id: 'b', versionId: version.id };
  const child = { ...version, id: 'v-child', parentVersionId: version.id };
  const unlinked = { ...version, rows: version.rows.map((row, i) => (i === 0 ? { ...row, libraryId: null } : row)) };

  it('the words the edit began from: untouched, renamed since, a style row gone or doubled', () => {
    expect(keptEditBase(record, here())).toEqual(WORDS);
    expect(keptEditBase(record, here({ recipe: { ...recipe, name: 'Renamed', description: 'Since.' } }))).toEqual(WORDS);
    expect(keptEditBase(record, here({ styles: STYLE_ROWS.filter((row) => row !== french) }))).toEqual(WORDS);
    expect(keptEditBase(record, here({ styles: [{ ...french, id: 'twin' }, ...STYLE_ROWS] }))).toEqual(WORDS);
  });

  it.each([
    ['a batch', record, { batches: [batch] }],
    ['a later version', record, { versions: [version, child] }],
    ['a parent', record, { version: { ...version, parentVersionId: 'v0' } }],
    ['an unlinked row', record, { version: unlinked }],
    ['no version', record, { version: undefined, versions: [] }],
    ['no recipe', record, { recipe: undefined }],
    ['a version saved over', record, { version: { ...version, versionLabel: 'Saved over' } }],
    ['a damaged record', { ...record, payload: { colour: 'red' } }, {}],
    ['a record with no base', { ...record, baseVersion: undefined, baseFingerprint: undefined, baseWords: undefined }, {}],
    ['another kind', { ...record, kind: 'plan' }, {}],
  ])('%s: null, and it does not fit', (_name, kept, over) => {
    expect(keptEditBase(kept, here(over))).toBeNull();
    if (kept.kind === 'edit') expect(keptDraftFits(kept, { ...here(over), catalog })).toBe(false);
  });

  it('keptDraftFits: an edit by keptEditBase, a pen\'s draft as before', () => {
    expect(keptDraftFits(record, { ...here(), catalog })).toBe(true);
    const plan = buildDraftRecord({ versionId: version.id, kind: 'plan', payload: penDraftFromVersion(version), now: '2026-12-24T00:00:00.000Z' });
    expect(keptDraftFits(plan, { ...here({ batches: [batch] }), catalog })).toBe(true);
    expect(keptDraftFits({ ...plan, payload: null }, { ...here(), catalog })).toBe(false);
  });
});
