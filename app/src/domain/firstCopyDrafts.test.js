// The first copy's drafts rule (D-04, D-07): one pure function, one test per
// draft kind. A pen draft (plan, record, amend) or an edit draft stays when its
// version is in the copy; a create draft stays when it fits and the copy holds
// nothing it could be tested against; anything else goes.
import { describe, it, expect } from 'vitest';
import { draftsKeptAtFirstCopy } from './firstCopyDrafts.js';
import { buildDraftRecord } from './draft.js';

const NOW = '2026-12-13T09:00:00.000Z';
const copyIds = new Set(['v-in-copy']);

function penDraft(kind, versionId, extra = {}) {
  return buildDraftRecord({ versionId, kind, payload: {}, now: NOW, ...extra });
}
function creationDraft(kind, versionId) {
  return buildDraftRecord({ versionId, kind, payload: { recipeId: 'r-new', versionId, name: 'Lemon' }, now: NOW });
}

describe('draftsKeptAtFirstCopy, per draft kind', () => {
  it('a plan draft whose version is in the copy is kept; one whose version is not is removed', () => {
    const fits = penDraft('plan', 'v-in-copy');
    const lost = penDraft('plan', 'v-gone');
    expect(draftsKeptAtFirstCopy([fits, lost], copyIds)).toEqual({ keep: ['v-in-copy'], remove: ['v-gone'] });
  });

  it('a record draft whose version is in the copy is kept; one whose version is not is removed', () => {
    const fits = penDraft('record', 'v-in-copy');
    const lost = penDraft('record', 'v-gone');
    expect(draftsKeptAtFirstCopy([fits, lost], copyIds)).toEqual({ keep: ['v-in-copy'], remove: ['v-gone'] });
  });

  it('an amend draft whose version is in the copy is kept; one whose version is not is removed', () => {
    const fits = penDraft('amend', 'v-in-copy', { amendingBatchId: 'b1' });
    const lost = penDraft('amend', 'v-gone', { amendingBatchId: 'b1' });
    expect(draftsKeptAtFirstCopy([fits, lost], copyIds)).toEqual({ keep: ['v-in-copy'], remove: ['v-gone'] });
  });

  it('an edit draft whose version is in the copy is kept; one whose version is not is removed', () => {
    const fits = creationDraft('edit', 'v-in-copy');
    const lost = creationDraft('edit', 'v-gone');
    expect(draftsKeptAtFirstCopy([fits, lost], copyIds)).toEqual({ keep: ['v-in-copy'], remove: ['v-gone'] });
  });

  it('a create draft that passes draftMatchesCreate is kept whatever the copy holds, even an empty copy', () => {
    const create = creationDraft('create', 'v-new');
    expect(draftsKeptAtFirstCopy([create], copyIds)).toEqual({ keep: ['v-new'], remove: [] });
    expect(draftsKeptAtFirstCopy([create], new Set())).toEqual({ keep: ['v-new'], remove: [] });
  });

  it('a create draft that fails draftMatchesCreate is removed', () => {
    const broken = { ...creationDraft('create', 'v-new'), shapeVersion: -1 };
    expect(draftsKeptAtFirstCopy([broken], copyIds)).toEqual({ keep: [], remove: ['v-new'] });
  });

  it('a draft of an unknown kind is removed', () => {
    const odd = { versionId: 'v-in-copy', kind: 'sketch' };
    expect(draftsKeptAtFirstCopy([odd], copyIds)).toEqual({ keep: [], remove: ['v-in-copy'] });
  });

  it('a draft of kind pen is removed: the family name is not one of the five stored kinds', () => {
    const family = { versionId: 'v-in-copy', kind: 'pen' };
    expect(draftsKeptAtFirstCopy([family], copyIds)).toEqual({ keep: [], remove: ['v-in-copy'] });
  });

  it('an entry that is not a plain object is never kept', () => {
    expect(draftsKeptAtFirstCopy([null, 'x', 5, []], copyIds)).toEqual({ keep: [], remove: [] });
  });
});
