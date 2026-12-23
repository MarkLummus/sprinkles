import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { repository } from '../store/repository.js';

// The page's record loading (Phase 8, EDIT-05, cut 2, D-03).
//
// This hook owns the reads the recipe page makes behind the repository seam and
// the state they fill, and loadFailed, which any failed read sets. It is settled
// before the kept-draft restore, which waits on loadFailed. The hook never reads
// version outside an effect, so it is safe above the page's early returns. It
// owns no title, draft or pen: the setters it hands back (setVersion,
// setVersions, setBatches, setRecipe, setDrafts) are for the page's own save and
// discard handlers, which keep calling them from where they are.
//
// Everything is read together and drawn in one update, at mount and again, in
// place, each time `revision` rises (router.jsx), so the page never shows half a
// read. `held` is true while a pen or the Rename form is open, and `isOpen()`
// answers the same for this moment, before React has drawn it: what lands then,
// a failure included, is not taken, and the page reads once more when it closes.
// A read begun before a pen opened, or before a newer read, is dropped.
// `onLanding(records)` runs in the update that draws them.
// The drafts are asked for once `draftsSettled`, the page's own write or delete
// of a draft that is still out, is done, so that what Cancel deleted is not read
// back.
async function readRecords(versionId, draftsSettled) {
  const [version, batches, drafts, versions, allBatches] = await Promise.all([
    repository.getVersion(versionId),
    repository.listBatchesForVersion(versionId),
    Promise.resolve(draftsSettled).then(() => repository.listDrafts()),
    repository.listVersions(),
    repository.getAllBatches(),
  ]);
  if (!version) return { version: null, batches, drafts, versions, allBatches };
  const recipe = (await repository.getRecipe(version.recipeId)) ?? null;
  return { version, batches, drafts, versions, allBatches, recipe };
}

export function useRecipeData(versionId, { revision, held, isOpen, onLanding, draftsSettled }) {
  const [version, setVersion] = useState(undefined);
  const [recipe, setRecipe] = useState(undefined);
  const [batches, setBatches] = useState([]);
  // Every stored version: the strip (03-03) and the version-line uniqueness
  // check (D-04) both read this list.
  const [versions, setVersions] = useState([]);
  // Every kept draft: the band names a Next version draft waiting on another
  // version of this recipe (04-09). The page drops its own version's pen draft
  // from the list when it discards it.
  const [drafts, setDrafts] = useState([]);
  // Every batch in the store, for the recipe History outline (03.3-06
  // checkpoint feedback, G-03.3-4).
  const [allBatches, setAllBatches] = useState([]);
  // Set when a read fails with nothing open (WR-05): the page then says so
  // instead of rendering without data, and the draft restore never starts, so a
  // kept draft is never judged against reads that did not happen.
  const [loadFailed, setLoadFailed] = useState(false);
  // The revision the page shows, or null before the first read is taken.
  const shownRef = useRef(null);
  const onLandingRef = useRef(onLanding);
  onLandingRef.current = onLanding;

  useEffect(() => {
    if (held) {
      // The kept draft's pen can open just after a read failed: the pen is shown, over the records the page has.
      setLoadFailed(false);
      return undefined;
    }
    if (shownRef.current === revision) return undefined;
    let cancelled = false;
    readRecords(versionId, draftsSettled()).then(
      (records) => {
        if (cancelled || isOpen()) return;
        shownRef.current = revision;
        // Drawn before this task ends, so no press can open a pen on the old records and have the new ones under it.
        flushSync(() => {
          onLandingRef.current(records);
          setVersion(records.version);
          setRecipe(records.recipe);
          setBatches(records.batches);
          setVersions(records.versions);
          setDrafts(records.drafts);
          setAllBatches(records.allBatches);
          setLoadFailed(false);
        });
      },
      () => {
        if (!cancelled && !isOpen()) setLoadFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [versionId, revision, held]);

  // The cited batch the lineage line names (route-recipe-version.md § 3) and the
  // parent Show changes compares with (T-03-23, T-03-24): both live on the
  // parent and are read from the lists, never copied onto the child. Null when
  // the version names none, or the list does not hold it; the lineage line then
  // still names the parent from the child's own parentVersionLabel (D-10).
  const citedBatch = allBatches.find((batch) => batch.id === version?.citedBatchId) ?? null;
  const parentVersion = versions.find((candidate) => candidate.id === version?.parentVersionId) ?? null;

  return { version, setVersion, versions, setVersions, batches, setBatches, drafts, setDrafts, loadFailed, recipe, setRecipe, citedBatch, parentVersion, allBatches };
}
