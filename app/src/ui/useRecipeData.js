import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { repository } from '../store/repository.js';
import { catalogFrom, readSeedTables } from '../store/catalog.js';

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
//
// A pen never opens on the page's word: its opening (useKeptDraft) asks for the
// store's records as they are then (`readNow`), whether or not the page was told
// of a change, and draws them with the call it gets back, in the task that opens
// the pen. With the Rename form open that draws everything but the recipe, whose
// form keeps what is typed in it, and the page reads once more when it closes. A
// read of the page's own that is still out then is dropped.
//
// The drafts are asked for once `draftsSettled`, the page's own write or delete
// of a draft that is still out, is done, so that what Cancel deleted is not read
// back.
async function readRecords(versionId, draftsSettled, seedTables = false) {
  const [version, batches, drafts, versions, allBatches] = await Promise.all([
    repository.getVersion(versionId),
    repository.listBatchesForVersion(versionId),
    Promise.resolve(draftsSettled).then(() => repository.listDrafts()),
    repository.listVersions(),
    repository.getAllBatches(),
  ]);
  // A kept batch is judged on the store's scales and problems, and a kept edit on its styles, never on what this window
  // read at its boot. An edit names the ingredients it added by their library entries. An opening asks for them always
  // (17.1-02), so no form opens on what another window has added to since; with no kept draft to judge, a read of them
  // that fails opens the form on what the window holds, as before.
  const judged = drafts.some((record) => record.versionId === versionId && ['record', 'edit'].includes(record.kind));
  const tables = judged ? await readSeedTables(repository) : seedTables ? await readSeedTables(repository).catch(() => null) : null;
  const catalog = tables && catalogFrom(tables);
  const library = tables ? tables.library : [];
  if (!version) return { version: null, batches, drafts, versions, allBatches, catalog, library };
  const recipe = (await repository.getRecipe(version.recipeId)) ?? null;
  return { version, batches, drafts, versions, allBatches, recipe, catalog, library };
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
  // The library's entries, read with a kept edit only.
  const [library, setLibrary] = useState([]);
  // Set when a read fails with nothing open (WR-05): the page then says so
  // instead of rendering without data, and the draft restore never starts, so a
  // kept draft is never judged against reads that did not happen.
  const [loadFailed, setLoadFailed] = useState(false);
  // The revision the page shows, or null before the first read is taken and
  // while the page shows what was drawn around the Rename form.
  const shownRef = useRef(null);
  const onLandingRef = useRef(onLanding);
  onLandingRef.current = onLanding;
  const revisionRef = useRef(revision);
  revisionRef.current = revision;

  // Drawn before this task ends, so no press can open a pen on the old records and have the new ones under it.
  // Answers whether there is a page to open a pen on: not when the version or its recipe has gone, which with the
  // Rename form open is not drawn at all.
  function land(records, read) {
    const renaming = isOpen();
    const there = Boolean(records.version && records.recipe);
    if (renaming && !there) return false;
    shownRef.current = renaming ? null : read;
    flushSync(() => {
      onLandingRef.current(records);
      setVersion(records.version);
      if (!renaming) setRecipe(records.recipe);
      setBatches(records.batches);
      setVersions(records.versions);
      setDrafts(records.drafts);
      setAllBatches(records.allBatches);
      setLibrary(records.library);
      setLoadFailed(false);
    });
    return there;
  }

  // For an opening, which knows that no pen is open: the store as it is now, its seed tables included. A change the
  // page is told of while the read is out is read too.
  async function readNow() {
    let read;
    let records;
    do {
      read = revisionRef.current;
      records = await readRecords(versionId, draftsSettled(), true);
    } while (read !== revisionRef.current);
    return () => land(records, read);
  }

  useEffect(() => {
    if (held || shownRef.current === revision) return undefined;
    let cancelled = false;
    const dropped = () => cancelled || isOpen() || shownRef.current === revision;
    readRecords(versionId, draftsSettled()).then(
      (records) => {
        if (!dropped()) land(records, revision);
      },
      () => {
        if (!dropped()) setLoadFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
    // A read for a new version, revision or hold; land and isOpen read refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionId, revision, held]);

  // The cited batch the lineage line names (route-recipe-version.md § 3) and the
  // parent Show changes compares with (T-03-23, T-03-24): both live on the
  // parent and are read from the lists, never copied onto the child. Null when
  // the version names none, or the list does not hold it; the lineage line then
  // still names the parent from the child's own parentVersionLabel (D-10).
  const citedBatch = allBatches.find((batch) => batch.id === version?.citedBatchId) ?? null;
  const parentVersion = versions.find((candidate) => candidate.id === version?.parentVersionId) ?? null;

  return { version, setVersion, versions, setVersions, batches, setBatches, drafts, setDrafts, loadFailed, recipe, setRecipe, citedBatch, parentVersion, allBatches, library, readNow };
}
