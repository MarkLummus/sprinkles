import { draftFamily, draftMatchesCreate } from './draft.js';

// The five kinds a stored draft carries (the same list as draft.js's KINDS).
// draftFamily also accepts the family name 'pen', which no stored draft has, so
// the kind is checked here first and draftFamily never decides a draft alone.
const STORED_KINDS = ['plan', 'record', 'amend', 'create', 'edit'];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * draftsKeptAtFirstCopy(drafts, copyVersionIds) -> { keep, remove }, the drafts'
 * keys (a draft is keyed by its versionId) in two arrays (D-04, D-07).
 *
 * A pen draft (plan, record, amend) or an edit draft stays when its version is
 * in the copy and goes when it is not. A create draft belongs to no stored
 * version, so the copy does not decide it: it stays when draftMatchesCreate
 * passes and goes when it fails. A draft of any other kind, 'pen' the family
 * name included, goes. An entry that is not a plain object is never kept and
 * has no key to name, so it appears in neither array.
 *
 * Whether a kept pen or edit draft still fits its version is not asked here:
 * the page's fit test runs when the draft is opened, as it does today.
 */
export function draftsKeptAtFirstCopy(drafts, copyVersionIds) {
  const keep = [];
  const remove = [];
  for (const draft of drafts) {
    if (!isPlainObject(draft)) continue;
    const family = STORED_KINDS.includes(draft.kind) ? draftFamily(draft.kind) : null;
    const fits =
      family === 'create' ? draftMatchesCreate(draft) : family !== null && copyVersionIds.has(draft.versionId);
    (fits ? keep : remove).push(draft.versionId);
  }
  return { keep, remove };
}
