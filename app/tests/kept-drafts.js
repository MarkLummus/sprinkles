// A kept pen draft as the page would write it for this version or batch, so that it fits (261224-gjd).
import { buildDraftRecord } from '../src/domain/draft.js';
import { penDraftFromVersion } from '../src/domain/penDraft.js';
import { blankRecordDraft, draftFromBatch } from '../src/domain/recordDraft.js';

export function fittingDraft(kind, version, batch = null) {
  const form = kind === 'plan' ? penDraftFromVersion(version) : kind === 'amend' ? draftFromBatch(batch) : blankRecordDraft();
  return buildDraftRecord({ versionId: version.id, kind, payload: form, amendingBatchId: batch?.id ?? null, amendBaseline: kind === 'amend' ? form : null, now: '2026-12-16T09:00:00.000Z' });
}
