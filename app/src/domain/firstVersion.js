// Pure. No framework, no DOM, no store import. Who may edit a first version,
// whether a kept draft can still be opened on its version (261224-r76), and the
// record comparison and error the store's guarded writes share (Phase 11
// STRUCT-04, D-03, D-06). The version page, the edit route and the store's own
// transaction all call firstVersionRefusal, so the three never disagree on who
// may edit (RESEARCH G-8).

import { activeRows } from './rows.js';
import { draftMatchesEdit, draftMatchesVersion } from './draft.js';
import { editBaseWords, editSeed } from './creationSave.js';

/**
 * firstVersionRefusal({ version, versions, batches }) -> null when the stored
 * `version` may still be edited as a first version, else the first reason it
 * may not, checked in this order:
 *   'gone'          there is no such version
 *   'not-first'     it has a parent
 *   'has-batch'     a batch is stored for it (the edit window closes at the
 *                   first batch)
 *   'has-child'     some version names it as its parent
 *   'unlinked-row'  an ACTIVE row has no library link, so it cannot become a
 *                   create-shaped draft (RESEARCH G-8); a row the pen struck is
 *                   not read, activeRows having dropped it
 * `versions` is every stored version and `batches` any versions' batches: the
 * batch check filters by the version's id.
 */
export function firstVersionRefusal({ version, versions, batches }) {
  if (!version) return 'gone';
  if (version.parentVersionId !== null && version.parentVersionId !== undefined) return 'not-first';
  if (batches.some((batch) => batch.versionId === version.id)) return 'has-batch';
  if (versions.some((other) => other.parentVersionId === version.id)) return 'has-child';
  if (activeRows(version).some((row) => row.libraryId === null || row.libraryId === undefined)) return 'unlinked-row';
  return null;
}

/** isEditableFirstVersion(args) -> true when firstVersionRefusal(args) is null. */
export function isEditableFirstVersion(args) {
  return firstVersionRefusal(args) === null;
}

/**
 * keptEditBase(record, { version, recipe, versions, batches, styles }) -> the recipe words the kept edit began from
 * (editBaseWords) when it can still be opened and saved, else null: the record is no edit draft, its version may no
 * longer be edited, its version or recipe is gone, or the version was saved over since. A rename alone is no change.
 * `styles` are read only for an edit kept before records carried baseVersion.
 */
export function keptEditBase(record, { version, recipe, versions, batches, styles }) {
  if (!draftMatchesEdit(record) || !recipe || firstVersionRefusal({ version, versions, batches }) !== null) return null;
  return editBaseWords(record, editSeed(version, recipe, styles), version);
}

/**
 * keptDraftFits(record, { version, recipe, versions, batches, catalog }) -> whether the draft kept on `version` can be
 * opened there: an edit by keptEditBase, any other by draftMatchesVersion. The one judge of the recipe page, the edit
 * route, Home, the phone's Edit page and the sync guard, so none can send the maker where another refuses. `batches`
 * are that version's own.
 */
export function keptDraftFits(record, { version, recipe, versions, batches, catalog }) {
  if (record?.kind === 'edit') return keptEditBase(record, { version, recipe, versions, batches, styles: catalog.styles }) !== null;
  return draftMatchesVersion(record, version, batches, catalog);
}

/**
 * editStateFor({ version, versions, batches, drafts }) -> 'editing' | 'editable'
 * | null, for the version page and the Notebook. Of the records in `drafts`
 * under the version's id:
 *   one that fits draftMatchesEdit -> 'editing', whatever firstVersionRefusal
 *       says: while an edit is kept the page reads Resume editing and offers no
 *       pen (D-04), and a stale edit stays reachable until Cancel (D-06)
 *   any other record -> null: a pen's draft is kept, so Edit is not offered
 *       (RESEARCH G-1c, D-23)
 *   none -> 'editable' when the version is eligible, else null
 */
export function editStateFor({ version, versions, batches, drafts }) {
  if (!version) return null;
  const kept = drafts.filter((record) => record.versionId === version.id);
  if (kept.some(draftMatchesEdit)) return 'editing';
  if (kept.length > 0) return null;
  return firstVersionRefusal({ version, versions, batches }) === null ? 'editable' : null;
}

// canonical, sameRecord and fingerprint live in canonical.js, so the sync merge rule can use
// them without this module's imports; they are re-exported here for every existing importer.
export { sameRecord, fingerprint } from './canonical.js';

/**
 * VersionChangedError -> what the store throws when a version is no longer what
 * the writer read: `reason` is 'gone' (no version under the id), 'has-batch' (a
 * batch is stored for it), 'has-child' (a version names it as its parent) or
 * 'changed' (the stored version is not the record the writer read). Nothing is
 * written. It lives in this pure module, beside
 * sameRecord, and not in the repository module, because the page tests mock
 * the repository module whole and the pen's instanceof test must still
 * resolve.
 */
export class VersionChangedError extends Error {
  constructor(versionId, reason) {
    super(`Version ${versionId} is no longer what the writer read (${reason}), so it was not stored.`);
    this.name = 'VersionChangedError';
    this.versionId = versionId;
    this.reason = reason;
  }
}
