// A kept pen draft as the page would write it for this version or batch, so that it fits (261224-gjd).
import { normalizeCreateDraft } from '../src/domain/creation.js';
import { draftFromVersion, editBase } from '../src/domain/creationSave.js';
import { normalizeAllocation } from '../src/domain/creationSteps.js';
import { buildDraftRecord } from '../src/domain/draft.js';
import { penDraftFromVersion } from '../src/domain/penDraft.js';
import { blankRecordDraft, draftFromBatch } from '../src/domain/recordDraft.js';

export function fittingDraft(kind, version, batch = null) {
  const form = kind === 'plan' ? penDraftFromVersion(version) : kind === 'amend' ? draftFromBatch(batch) : blankRecordDraft();
  return buildDraftRecord({ versionId: version.id, kind, payload: form, amendingBatchId: batch?.id ?? null, amendBaseline: kind === 'amend' ? form : null, now: '2026-12-16T09:00:00.000Z' });
}

// A kept Edit of a first version, the same way (261224-r76). `styles` are the store's style rows; `typed` is laid over the
// payload.
export function fittingEdit(version, recipe, styles = [], typed = {}) {
  const seed = normalizeAllocation(normalizeCreateDraft(draftFromVersion(version, recipe, styles)));
  return { ...buildDraftRecord({ versionId: version.id, kind: 'edit', payload: { ...seed, ...typed }, typedOn: seed, now: '2026-12-16T09:00:00.000Z' }), ...editBase(seed, version) };
}
