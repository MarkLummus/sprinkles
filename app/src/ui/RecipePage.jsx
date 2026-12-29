import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, matchPath, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { repository } from '../store/repository.js';
import { versionsForRecipe } from '../domain/lineage.js';
import { draftMatchesVersion, newestDraft } from '../domain/draft.js';
import { derivePenState, isPenDraftDirty } from '../domain/penDraft.js';
import { editStateFor, keptDraftFits } from '../domain/firstVersion.js';
import { isChurnDateRequired, isDraftDirty } from '../domain/recordDraft.js';
import { BatchRow } from './BatchRow.jsx';
import { RecipeBand } from './RecipeBand.jsx';
import { VersionRow } from './VersionRow.jsx';
import { GoToBatch } from './GoToBatch.jsx';
import { RecipeHistory } from './RecipeHistory.jsx';
import { PenFoot } from './PenFoot.jsx';
import { RecipeSheet } from './RecipeSheet.jsx';
import { useBelow724, useBelowDesktop, useFold } from './useBelowDesktop.js';
import { useVersionPen } from './useVersionPen.js';
import { useDraftWriter, useKeptDraft } from './useKeptDraft.js';
import { useBatchRecording } from './useBatchRecording.js';
import { useRouteIntents } from './useRouteIntents.js';
import { useAnnouncer } from './useAnnouncer.js';
import { useRecipeData } from './useRecipeData.js';
import { sheetView } from './sheetView.js';
import { useCatalog } from './CatalogContext.jsx';
import { usePlace } from './placeContext.js';
import { editPath } from './notebookPaths.js';
import { renameHeldStatus } from './draftNotice.js';
import { renameUpdateBlockedStatus, useHoldUpdate } from './shellUpdate.js';
import { otherWindowHas, penKey } from './openPens.js';
import { KeptDraft, misfitSpoken } from './KeptDraft.jsx';

export { VERSION_SAVED_STATUS, VERSION_SAVE_ERROR, VERSION_BLOCKED_STATUS } from './useVersionPen.js';

export { DRAFT_KEPT_STATUS } from './useKeptDraft.js';

export {
  MEASURED_INVALID_STATUS,
  CHURN_DATE_BLOCKED_STATUS,
  BATCH_SAVE_ERROR,
  TASTING_REMOVED_EMPTY_STATUS,
  TASTING_REMOVED_DATA_STATUS,
  TASTING_RESTORED_STATUS,
} from './useBatchRecording.js';

// The one line the page shows when a store read fails (WR-05). Word for word
// the boot failure line in main.jsx, so it adds no new words; it answers the
// boot's 'Opening your recipes…' in the same words (Mark, 2026-10-25,
// decide-notice-copy).
export const PAGE_LOAD_ERROR = 'Couldn’t open your recipes. Try reloading.';

// The not-found markup (03.5-02, decisions_recorded 3): shared by a version
// missing outright and by a version whose recipeId does not match the
// route's own recipeId (a wrong-address read, not a real recipe). Exported
// so NotebookRedirects.jsx's LegacyRecipeRedirect and NotebookLatestRedirect
// render the identical not-found page rather than inventing a second one.
export function RecipeNotFound() {
  return (
    <div className="not-found">
      <p>No recipe found for this version.</p>
      <Link to="/" tabIndex={0}>Back to the recipe list</Link>
    </div>
  );
}

// What the page shows in place of itself when a store read fails (WR-05): the
// not-found container, which already paints the Sheet ground, holding the one
// line. No link: the running head above leads home.
function PageLoadFailed() {
  return (
    <div className="not-found">
      <p>{PAGE_LOAD_ERROR}</p>
    </div>
  );
}

// The brief's book spread, in semantic regions, each wearing its
// plain-language name. The margin's derived-advisories block (FORM2-02)
// renders nothing visible when the version has none — no placeholder text.
export function RecipePage({ onPageStatus = () => {}, onPenOpenChange = () => {}, onRenamingChange = () => {}, onReadAgain = () => {}, revision = 0, renameFormRef = { current: null }, leaveRef = { current: null } }) {
  const { recipeId, versionId, batchId } = useParams();
  const navigate = useNavigate();
  // The catalog (the core scales and problems the tables hold) is read here,
  // at the route level, and handed down to the record pen (D-02).
  const { catalog, takeCatalog } = useCatalog();
  // The fork's landing focus signal: read once here so the saved child
  // can identify itself before offering another Next version action.
  const location = useLocation();
  const focusVersionOnMount = Boolean(location.state?.focusVersion);
  const focusBatchOnMount = Boolean(location.state?.focusBatch);
  // The show-changes state (D-02): on when the `changes` key is present in
  // the URL's search parameters at all — its value is never consulted, so
  // presence is the whole signal. Composes with both /recipe/:id and
  // /recipe/:id/batch/:batchId with no new route, since both already
  // resolve to this component. setSearchParams's default history behaviour
  // (a push, not a replace) is left alone: that is what makes the browser's
  // own back button return to the clean reading, with no extra code.
  const [searchParams, setSearchParams] = useSearchParams();
  const showingChanges = searchParams.has('changes');
  // The three live regions' text and announce, with the guarded five-second
  // clear (useAnnouncer owns them).
  const { formStatus, setFormStatus, tastingStatus, setTastingStatus, recordStatus, setRecordStatus, announce } = useAnnouncer();
  // The pen layer's state (route-recipe-batch.md § 3): a mode, one of
  // 'reading' | 'recording' | 'developing', and the draft form state it is
  // recorded into. mode is never derived from the URL — only the margin's
  // own control, and now the headnote's, ask for it (D-19).
  //
  // openRef says what is open now: it is written by the call that opens or closes
  // a pen or the Rename form, before React draws it, so a read of the store that
  // lands in between is not taken under a pen (useRecipeData).
  const openRef = useRef({ mode: 'reading', renaming: false });
  const [mode, setShownMode] = useState('reading');
  const setMode = (next) => {
    openRef.current.mode = next;
    setShownMode(next);
  };
  const [renaming, setRenaming] = useState(false);
  const handleRenamingChange = useCallback(
    (open) => {
      openRef.current.renaming = open;
      setRenaming(open);
      onRenamingChange(open);
    },
    [onRenamingChange],
  );
  // The record reads and the state they fill, settled before the kept-draft
  // restore that waits on loadFailed (useRecipeData owns them). A change from
  // another device, or another window's Save, raises `revision` (router.jsx) and
  // the page reads again in place.
  const { version, setVersion, versions, setVersions, batches, setBatches, drafts, setDrafts, loadFailed, recipe, setRecipe, citedBatch, parentVersion, allBatches, library, readNow } = useRecipeData(versionId, {
    revision,
    held: mode !== 'reading' || renaming,
    isOpen: () => openRef.current.mode !== 'reading' || openRef.current.renaming,
    draftsSettled: () => draftWriter.inflightRef.current,
    onLanding(records) {
      focusedRef.current = document.activeElement;
      if (records.catalog) takeCatalog(records.catalog);
      holdStored(records);
    },
  });
  // The kept draft's writer (refs, flush and discard; no effect), then the
  // record pen and the version pen, which take discardDraft from it (D-08).
  // useKeptDraft, below, takes the writer and both pens' restores.
  // The pens take the page's discardDraft: the writer's discard plus, once its
  // delete resolves, this version's pen draft dropped from the drafts list, so
  // Edit comes back without a reload (bug-edit-missing-after-cancelled-restored-draft).
  // The trim waits for the delete: while the record may still be stored, Edit
  // must not be offered (T-11-56), and a failed delete trims nothing. An edit,
  // a create or an unknown kind stays in the list, as the store leaves it.
  const draftWriter = useDraftWriter(versionId);
  // The Edit page draws no Rename form, and another recipe's page none of this one, so a press that would go there with
  // words typed in it stays and says so.
  const renameHolds = (ask) => {
    const form = renameFormRef.current;
    if (!form?.changed) return false;
    onPageStatus(renameHeldStatus(form.filledFrom.name, ask));
    // Use it here leaves the focus nowhere: the form that holds the page takes it. So does a press refused while the
    // notice with buttons stands, when this sentence is said but not drawn.
    const focused = document.activeElement;
    if (!focused || focused === document.body || document.querySelector('.sc-ask')) rootRef.current?.querySelector('textarea[aria-label="Recipe name"]')?.focus();
    return true;
  };
  // What the route's blocker asks (router.jsx): a move to another address of the recipe takes the form along, and any
  // other stays while the form holds typed words. A page that failed to read or found nothing has no form to close,
  // so it holds nothing; one still reading does.
  useEffect(() => {
    leaveRef.current = ({ nextLocation }) => {
      const shown = !loadFailed && recipe !== null && (version === undefined || version?.recipeId === recipeId);
      const stays = ['', '/batch/:batchId'].some((end) => matchPath(`/notebook/:recipeId/:versionId${end}`, nextLocation.pathname)?.params.recipeId === recipeId);
      // renameHolds is asked last: it speaks.
      return shown && !stays && renameHolds({ act: 'leave' });
    };
    return () => {
      leaveRef.current = null;
    };
  });
  // A Rename form carried here is drawn once the version is read; until then the page holds for its words.
  const carriedForm = version === undefined && !loadFailed && renameFormRef.current?.filledFrom.id === recipeId ? renameFormRef.current : null;
  useHoldUpdate(carriedForm?.changed ? renameUpdateBlockedStatus(carriedForm.filledFrom.name) : null);
  // The newest save of either pen, for useKeptDraft: a page left while it is out keeps the version's claim until it ends.
  const savingRef = useRef(null);
  // flushAllKeptDrafts waits for the writer's newest write and for a final discard's delete, not for a pen's plain
  // discard, so the delete is put where the flush looks (inflightRef): a pen's open-pen registration (router.jsx)
  // is let go only once the Cancel's delete has landed, and the change held for the pen is then applied over no
  // draft (plan 17-12, Q5).
  const discardDraft = () => {
    const deleted = draftWriter.discardDraft();
    const landed = Promise.all([draftWriter.inflightRef.current ?? true, deleted.then(() => true, () => false)]).then((answers) => answers.every(Boolean));
    draftWriter.inflightRef.current = landed;
    landed.then(() => {
      if (draftWriter.inflightRef.current === landed) draftWriter.inflightRef.current = null;
    });
    deleted.then(
      () =>
        setDrafts((kept) =>
          kept.filter((record) => !(record.versionId === versionId && ['plan', 'record', 'amend'].includes(record.kind))),
        ),
      () => {},
    );
    return deleted;
  };
  // The record pen's draft, its amend target, baseline and opener, its
  // blocked-save state, the pending undo, the attempt counters the Batch aside's
  // focus landings read, the batch save and the nineteen batch handlers
  // (useBatchRecording owns all of them).
  const {
    draft,
    amendingBatchId,
    amendBaseline,
    amendOpener,
    recordOpener,
    fieldErrors,
    invalidFieldTarget,
    blockedDateMessage,
    blockedDateAttempt,
    pendingUndo,
    addTastingAttempt,
    removeTastingAttempt,
    restoreAttempt,
    batchSaveAction,
    focusBatchAttempt,
    focusBatch,
    restoreRecord,
    handleStartRecording: startRecording,
    handleChangeRecordField,
    handleChangeSegment,
    handleChangeRecordMark,
    handleClearAxisMark,
    handleClearSegment,
    handleChangeMarkOne,
    handleClearMarkOne,
    handleChangeDefect,
    handleToggleDeclaredDefect,
    handleChangeStepChange,
    handleChangeAsMade,
    handleStartAmending: startAmending,
    handleStartTasting: startTasting,
    handleAddTasting,
    handleRemoveTasting,
    handleUndoRemove,
    handleSaveBatch,
    closeRecording,
    handleCancelRecording,
  } = useBatchRecording({ version, catalog, batches, batchId, setBatches, setMode, announce, setFormStatus, setTastingStatus, setRecordStatus, onPageStatus, discardDraft, endWith: draftWriter.endWith, savingRef, navigate });
  const {
    penDraft,
    blockedMessage,
    blockedTarget,
    versionSaveAction,
    penOpenedAtRef,
    restorePlan,
    handleStartDeveloping: startDeveloping,
    closeDeveloping,
    handleCancelDeveloping,
    handleChangePenField,
    handleChangePenGrams,
    handleTogglePenRowRemoved,
    handleTogglePenLineRemoved,
    handleChangePenStepField,
    handleChangePenStepTarget,
    handleTogglePenStepUses,
    handleTogglePenStepRemoved,
    handleMovePenStep,
    handleRestorePenStep,
    handleChangePenNoteText,
    handleRemovePenNote,
    handleSaveAsNewVersion,
    handleSaveOverVersion,
  } = useVersionPen({ version, versions, batches, setMode, setVersion, setVersions, announce, onPageStatus, discardDraft, endWith: draftWriter.endWith, savingRef, readAgain: onReadAgain, navigate });

  // D-20: the tab title leads with the recipe name while the page is mounted
  // (a plain string, never markup, T-04-27); the print route sets its own.
  const recipeName = recipe ? recipe.name : null;
  useEffect(() => {
    if (recipeName === null) return undefined;
    document.title = `${recipeName} · Sprinkles`;
    return () => {
      document.title = 'Sprinkles';
    };
  }, [recipeName]);

  // A page read again keeps its controls' nodes, and so its focus. When the change took away the control that had
  // focus, or a press found one and its button went, the version heading takes it and the page is not scrolled
  // (decide-sync-focus-when-control-gone). focusedRef is what had focus as the records landed; the body and the bar
  // never go.
  const rootRef = useRef(null);
  const focusedRef = useRef(null);
  useEffect(() => {
    const focused = focusedRef.current;
    focusedRef.current = null;
    if (focused && !focused.isConnected) focusHeading({ preventScroll: true });
  }, [version]);
  function focusHeading(options) {
    const heading = rootRef.current?.querySelector('.notebook-version__identity');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus(options);
  }

  // The window's phone cut (724), read once here, above the early returns, like
  // every hook: the kept-draft restore below needs it, and so do the band, the
  // sheet and the log further down.
  const below724 = useBelow724();

  // The editing place (17.1): one window of a browser has a form open.
  const place = usePlace();

  // Kept drafts (04-09, D-14 to D-17): the restore, persist and pagehide
  // effects live in useKeptDraft, called after the version pen so it can take
  // the pen's restorePlan (D-08). Its openDraft is how every pen below opens.
  // Below 724 the phone opens no pen, so a Next version draft is left shut
  // (keepPlanShut, PHONE-01, CONTRACT section 2); planGuard is the page's one
  // answer to whether one is held (T-12-53).
  const { heldPlan, planGuard, misfit, swapped, quietOpen, discardMisfit, holdStored, openDraft } = useKeptDraft({
    writer: draftWriter,
    versionId,
    recipeId,
    batchId,
    version,
    recipe,
    versions,
    batches,
    catalog,
    loadFailed,
    mode,
    amendingBatchId,
    penDraft,
    draft,
    amendBaseline,
    amendOpener,
    penOpenedAtRef,
    onRestorePlan: restorePlan,
    onRestoreRecord: restoreRecord,
    // The store holds one draft per version key, so a Discard that deleted it
    // leaves nothing for this version. Dropping the entry lets Edit show without
    // a reload. The trim waits for the delete, as the Cancel discard's does
    // (T-11-56), and the version's heading takes the focus the button had.
    onDiscarded() {
      setDrafts((kept) => kept.filter((record) => record.versionId !== versionId));
      focusHeading();
    },
    onBlockGone: () => focusHeading({ preventScroll: true }),
    isRenaming: () => openRef.current.renaming,
    renameHolds,
    blockHasFocus: () => Boolean(rootRef.current?.querySelector('.notebook-kept-draft')?.contains(document.activeElement)),
    arrivedQuiet: Boolean(location.state?.quiet),
    onUnread: () => onPageStatus(PAGE_LOAD_ERROR),
    savingRef,
    keepPlanShut: below724,
    isPenOpen: () => openRef.current.mode !== 'reading',
    readNow,
    onPageStatus,
    navigate,
    place,
    // Read once, at the mount: a press on another address may have moved the maker here (a draft's own batch).
    arrivedState: location.state,
    // Another window takes the place: the form that is open closes, its draft left as it is, and the page reads what is
    // stored. Answers what opens that form again.
    onPutAway() {
      const again =
        openRef.current.mode === 'developing'
          ? { act: 'next', open: () => openersRef.current.developing() }
          : amendingBatchId
            ? {
                act: amendOpener === 'record-a-tasting' ? 'tasting' : 'correct',
                batchId: amendingBatchId,
                open: () => openersRef.current.amending(amendingBatchId, { opener: amendOpener }),
              }
            : { act: 'batch', open: () => openersRef.current.recording({ opener: recordOpener }) };
      flushSync(() => {
        if (openRef.current.mode === 'developing') closeDeveloping();
        else closeRecording();
      });
      onReadAgain();
      return again;
    },
  });
  // Read once: left in the entry, a reload or Back would say it again of the same draft.
  const swappedReadRef = useRef(false);
  useEffect(() => {
    if (!location.state?.swapped || swappedReadRef.current) return;
    swappedReadRef.current = true;
    const { swapped: _read, ...rest } = location.state;
    navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: rest });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const planHeld = planGuard;
  // STRUCT-04 (plan 11-12): whether this version can be edited, is being
  // edited, or neither; null until the version is read. The version, its batches,
  // every version and the drafts are read together, so Edit never shows before a
  // disqualifying batch, child or draft has arrived (T-11-56). A kept draft
  // that no longer fits is left out of the drafts, so Edit is drawn and its press is refused in words.
  const editState = editStateFor({ version, recipe, versions, batches, drafts: misfit ? drafts.filter((record) => record.versionId !== versionId) : drafts, catalog });

  // The openers. Every one asks useKeptDraft's openDraft, which claims the
  // version's one pen and reads the kept draft first, so kept words of any kind
  // come back in place of the pen pressed and are never written over (a kept
  // edit sends the press to the edit page, and below 724 a Next version draft
  // stays held shut, PHONE-01). The pressed pen opens only when nothing is kept,
  // through the openers of the newest render, so the records are looked at as
  // they are then. A batch is handed on by its id: one that has gone, or for a
  // tasting one already tasted, opens nothing. Edit asks the same way before it
  // goes to its page, so a refusal is said here, with focus on the button. Next
  // version also refuses below 724: it has no control there, and only a route
  // intent or a link from history state still asks.
  const fitsItsVersion = (record) =>
    keptDraftFits(record, {
      version: versions.find((candidate) => candidate.id === record.versionId),
      recipe,
      versions,
      batches: allBatches.filter((batch) => batch.versionId === record.versionId),
      catalog,
    });
  const openersRef = useRef(null);
  openersRef.current = {
    editing() {
      // Drawn at once, so that the editor has the place before this page lets go of it (17.1).
      if (editState !== null && !renameHolds({ act: 'edit' })) navigate(editPath(recipeId, versionId), { flushSync: true });
    },
    developing: startDeveloping,
    recording: startRecording,
    tasting(batchId) {
      const batch = batches.find((candidate) => candidate.id === batchId);
      if (batch && !batch.tasting) startTasting(batch);
    },
    amending(batchId, options) {
      const batch = batches.find((candidate) => candidate.id === batchId);
      if (!batch || (options?.opener === 'record-a-tasting' && batch.tasting)) return;
      startAmending(batch, options);
    },
  };
  const handleEdit = () => openDraft({ act: 'edit', open: () => openersRef.current.editing() });
  const handleStartDeveloping = () => {
    if (!below724) openDraft({ act: 'next', open: () => openersRef.current.developing() });
  };
  const handleStartRecording = (options) => openDraft({ act: 'batch', opener: options?.opener, open: () => openersRef.current.recording(options) });
  const handleStartTasting = ({ id }) => openDraft({ act: 'tasting', batchId: id, open: () => openersRef.current.tasting(id) });
  const handleStartAmending = ({ id }, options) =>
    openDraft({ act: options?.opener === 'record-a-tasting' ? 'tasting' : 'correct', batchId: id, open: () => openersRef.current.amending(id, options) });

  // The route intents (useRouteIntents): the band's Record tasting and Home's
  // Next version ask for a pen through route state, and a press that met a draft
  // of another batch brings what it asked for along; each is used once and goes
  // the way its button does.
  useRouteIntents({ location, navigate, batchId, batches, versions, drafts: drafts.filter(fitsItsVersion), version, onStartAmending: handleStartAmending, onStartDeveloping: handleStartDeveloping, onAsked: openDraft });

  // Escape (D-27): closes only an untouched pen, and does nothing at all
  // once the pen holds ink — Cancel is the one exit, so a stray key can
  // never discard a sheet of transcription. Registered on `document`, not
  // the article, so an Escape pressed while focus rests on `body` (the
  // state the critique found batch Cancel leaving behind) still closes
  // the pen. Reads the same two dirty checks the draft persistence in
  // useKeptDraft.js reads — introducing no third notion of dirtiness. An open but
  // empty tasting section (tastingOpen true, nothing else touched) counts
  // as no ink under isDraftDirty's own baseline/blank comparisons,
  // so Escape closes it exactly as it closes any other untouched pen
  // (RESEARCH.md Open Question 4). openPen is recomputed here via
  // derivePenState (not read as an outer variable) because this effect
  // must sit above the early returns below, where the page-level openPen
  // constant does not exist yet.
  useEffect(() => {
    const { openPen: escapeOpenPen } = derivePenState({ mode, amendingBatchId });
    if (escapeOpenPen === null) return undefined;
    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      if (escapeOpenPen === 'plan' && !isPenDraftDirty(mode, penDraft, version)) {
        handleCancelDeveloping();
      } else if ((escapeOpenPen === 'record' || escapeOpenPen === 'amend') && !isDraftDirty(mode, draft, amendBaseline)) {
        handleCancelRecording();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
    // Both Cancels use refs, setters and the page's own version id, so an older one does the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, amendingBatchId, penDraft, version, draft, amendBaseline]);

  // The Shell refuses Import while this is true. The router also learns which batch an amend pen edits, so it holds
  // that batch and not the whole version (SYNC-06).
  useEffect(() => {
    const shellOpenPen = derivePenState({ mode, amendingBatchId }).openPen;
    onPenOpenChange(shellOpenPen !== null, shellOpenPen === 'amend' ? amendingBatchId : null);
  }, [mode, amendingBatchId, onPenOpenChange]);

  // The folds at every width (sketch 011 decisions 18/19 and 33, 03.5-15/16):
  // two media reads, two cuts. Version details, History, Tasting and the batch
  // list read belowDesktop (BELOW_DESKTOP_QUERY, 1366), passed down as each
  // region's own foldsOpen prop (its negation): open by default from 1366,
  // closed below (decision 18, unchanged). Each fold starts at its width's
  // default on every visit and follows its own cut until the maker chooses
  // (useFold). Balance and Watch for read the other cut (984) and
  // live in RecipeSheet; Tasting's fold lives in BatchRow. Both hooks
  // below must sit above the early returns.
  const belowDesktop = useBelowDesktop();
  // The Batch fold (sketch 011 decision 50 C1, Mark 2026-10-05) is open on
  // first load at every width. Its default never changes, and nothing is
  // stored. It lives here so Go to batch can
  // open it in the same update that fires the landing.
  // RecipePage is keyed by recipe, version and batch, so moving to another
  // batch still opens it again.
  const [batchOpen, toggleBatch] = useFold(true);
  const arrivalRef = useRef(true);

  // The landing focus is the arrival's: a page drawn again after its error line, or after its version was gone, takes
  // no focus, so focus in the bar stays there.
  if (loadFailed || version === null) arrivalRef.current = false;

  if (loadFailed) return <PageLoadFailed />;
  if (version === undefined) return null;
  // The running head — the way home in every state, including this one
  // (route-recipe-version.md § 4) — is now drawn by the routed shell
  // (router.jsx), above this component and outside its key, so it also
  // covers the loading state above. A mistyped or since-removed version
  // id is no longer a dead end. A version whose own recipeId does not
  // match the route's recipeId is treated the same way (decisions_recorded
  // 3, 03.5-02) — a recipe never renders under a wrong address.
  if (version === null || version.recipeId !== recipeId) {
    return <RecipeNotFound />;
  }
  // `null` — a version whose recipeId names no stored recipe (03.5-04 Task 1)
  // — is treated as the same not-found page, for the same reason the
  // mismatched-recipeId branch above is: a recipe view never renders with no
  // recipe to show.
  if (recipe === null) return <RecipeNotFound />;

  // The one call site (D-UAT-1): every control that disables while a pen
  // is open reads openPen from here, never mode directly.
  const { openPen } = derivePenState({ mode, amendingBatchId });

  // D-01: on any version with no batch recorded and no child, both saves are
  // offered; on a churned version, or one that another version names as its
  // parent (CLASH-03), only Save (a fork) exists, so such a version's own
  // record is never written to (D04). Computed once here
  // and passed to both Versions' ceremony and PenFoot's repeated pair —
  // never twice (RESEARCH.md Pattern 2).
  const canSaveOver = batches.length === 0 && !versions.some((other) => other.parentVersionId === version.id);

  // The Next version draft waiting on another version of this recipe, if any
  // (the newest, when several): the band names it while no pen is open, and
  // the History rail draws it as its draft node.
  const recipeVersionIds = new Set(versionsForRecipe(versions, version.recipeId).map((candidate) => candidate.id));
  // A draft that would not reopen on its own version is not named (WR-09); the
  // same check also validates the versionLabel the band prints.
  const waitingPlanDraft = newestDraft(
    drafts.filter((record) => {
      if (record.kind !== 'plan' || record.versionId === version.id || !recipeVersionIds.has(record.versionId)) return false;
      const draftVersion = versions.find((candidate) => candidate.id === record.versionId);
      return draftMatchesVersion(
        record,
        draftVersion,
        allBatches.filter((batch) => batch.versionId === record.versionId),
        catalog,
      );
    }),
  );

  // The sheet's derived values, from the pure sheetView; the editing page's
  // pen compares against the stored version.
  //
  // Show changes is the reading's own state: while any pen is open the Sheet draws that
  // pen's own steps and table, whether or not the address holds the changes key. The
  // address keeps the key, so the changes come back when the pen closes. VersionRow names
  // its toggle from the address itself, a toggle not drawn while a pen is open.
  // (bug-record-pen-no-skipped-with-show-changes)
  const sheetShowsChanges = showingChanges && openPen === null;
  const view = sheetView({ version, baseline: version, mode, penDraft, parentVersion, showingChanges: sheetShowsChanges, batches, batchId });
  const { openBatch } = view;

  // The band's Go to batch row (sketch 011 decision 30). It opens the Batch
  // fold if the maker closed it (decision 50, Mark 2026-10-05), then runs the
  // same two lines an amendment save runs, so the body is shown before
  // BatchRow's landing focuses its Batch heading and draws the ring. The URL
  // and history are not touched.
  function handleGoToBatch() {
    if (!batchOpen) toggleBatch();
    focusBatch();
  }

  // The show-changes toggle (D-02): adds or deletes the `changes` key,
  // building a new URLSearchParams from the previous one rather than
  // mutating it, and leaving setSearchParams's default push behaviour
  // alone so the browser's own back button returns to the clean reading.
  function handleToggleShowChanges() {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (next.has('changes')) next.delete('changes');
      else next.set('changes', '');
      return next;
    });
  }

  // Rename's own write (03.5-04 Task 1, D-12): writes the recipe record
  // through the seam at once — no version, no Why, no fork, and no saved
  // Sheet is touched. RecipeBand owns its own error/saving state; this
  // handler's only job is the seam call and the local state update, the
  // same shape every other save in this file follows (Promise -> then
  // setState). The save carries the recipe the form was filled from as
  // `expected` (plan 17-19's checked save, F1), so a Rename over a recipe
  // another device changed is a clash at the store and never a silent
  // overwrite; the page then shows the recipe as stored.
  // The save also lands a change another device made while the form was open, unless another window has a pen on the
  // recipe.
  async function handleSaveRecipe(next, expected) {
    const key = penKey('recipes', next.id);
    const openPens = (await otherWindowHas(key)) ? [key] : [];
    return repository
      .saveRecipe(next, { expected, openPens })
      .then(() => repository.getRecipe(next.id))
      .then((stored) => setRecipe(stored ?? next));
  }

  // Discard takes the editing place for the length of its delete, and names the record the maker pressed it on: after a
  // wait behind the notice another may stand in the block. Use it here leaves the focus nowhere, so where nothing was
  // discarded it goes back to the button.
  function handleDiscard(event) {
    // The second click of a double-click: the first may only have told of a swap, not read yet.
    if (event.detail > 1) return;
    const pressed = misfit;
    place.run(async () => {
      await discardMisfit(pressed);
      const focused = document.activeElement;
      if (!focused || focused === document.body || focused.closest('.sc-ask')) rootRef.current?.querySelector('.notebook-kept-draft button')?.focus();
    });
  }

  return (
    <div className="notebook" ref={rootRef}>
      <header className="notebook-band">
        <div className="notebook-band__grid">
          <RecipeBand
            recipe={recipe}
            onSave={handleSaveRecipe}
            readStored={() => repository.getRecipe(recipe.id)}
            onPageStatus={onPageStatus}
            onRenamingChange={handleRenamingChange}
            formRef={renameFormRef}
            carried={renameFormRef.current?.filledFrom.id === recipeId ? renameFormRef.current : null}
          />

          <VersionRow
            version={version}
            versions={versions}
            mode={mode}
            penDraft={penDraft}
            batches={batches}
            citedBatch={citedBatch}
            parentVersion={parentVersion}
            showingChanges={showingChanges}
            openPen={openPen}
            canSaveOver={canSaveOver}
            saveAction={versionSaveAction}
            formStatus={formStatus}
            onStartDeveloping={handleStartDeveloping}
            onCancelDeveloping={handleCancelDeveloping}
            onChangePenField={handleChangePenField}
            onSaveAsNewVersion={handleSaveAsNewVersion}
            onSaveOverVersion={handleSaveOverVersion}
            onToggleShowChanges={handleToggleShowChanges}
            focusVersionOnMount={arrivalRef.current && focusVersionOnMount}
            versionLineBlockedAttempt={blockedTarget?.kind === 'versionLine' ? blockedTarget.attempt : null}
            versionLineError={blockedTarget?.kind === 'versionLine' ? blockedMessage : null}
            foldsOpen={!belowDesktop}
            below724={below724}
            quietOpen={quietOpen}
            onStartRecording={handleStartRecording}
            onStartTasting={handleStartTasting}
            amendOpener={amendOpener}
            recordOpener={recordOpener}
            draft={openPen === null ? waitingPlanDraft : null}
            ownDraft={openPen === null ? heldPlan : null}
            planHeld={planHeld}
            editState={editState}
            onEdit={handleEdit}
          />

          <GoToBatch batches={batches} onGo={handleGoToBatch} />
        </div>

        <RecipeHistory
          versions={versions}
          recipeId={version.recipeId}
          currentVersionId={version.id}
          allBatches={allBatches}
          openPen={openPen}
          draft={
            mode === 'developing' && penDraft
              ? { label: penDraft.versionLabel, createdAt: penOpenedAtRef.current }
              : null
          }
          waitingDraft={
            waitingPlanDraft
              ? { label: waitingPlanDraft.payload?.versionLabel ?? '', createdAt: waitingPlanDraft.penOpenedAt }
              : null
          }
          belowDesktop={belowDesktop}
        />
      </header>

      <p className="visually-hidden" role="status">{openPen === null && misfit ? misfitSpoken(misfit, swapped) : ''}</p>
      {openPen === null && misfit && (
        <div className="notebook-kept-draft">
          <KeptDraft record={misfit} swapped={swapped} version={version} batches={batches} catalog={catalog} library={library} onDiscard={handleDiscard} />
        </div>
      )}

      <div className="notebook-body">
        <div className="notebook-body__sheet">
          <RecipeSheet
            view={view}
            version={version}
            mode={mode}
            penDraft={penDraft}
            draft={draft}
            parentVersion={parentVersion}
            showingChanges={sheetShowsChanges}
            openPen={openPen}
            below724={below724}
            blockedTarget={blockedTarget}
            blockedMessage={blockedMessage}
            versionSaveAction={versionSaveAction}
            batchSaveAction={batchSaveAction}
            foot={
              <PenFoot
                openPen={openPen}
                batchSaveAction={batchSaveAction}
                tastingOpen={draft?.tastingOpen ?? false}
                pendingUndo={pendingUndo}
                onCancelRecording={handleCancelRecording}
                onSaveBatch={handleSaveBatch}
                onAddTasting={handleAddTasting}
              />
            }
            onChangePenField={handleChangePenField}
            onChangePenNoteText={handleChangePenNoteText}
            onRemovePenNote={handleRemovePenNote}
            onToggleShowChanges={handleToggleShowChanges}
            onChangeAsMade={handleChangeAsMade}
            onChangePenGrams={handleChangePenGrams}
            onTogglePenRowRemoved={handleTogglePenRowRemoved}
            onTogglePenLineRemoved={handleTogglePenLineRemoved}
            onChangeStepChange={handleChangeStepChange}
            onChangePenStepField={handleChangePenStepField}
            onChangePenStepTarget={handleChangePenStepTarget}
            onTogglePenStepUses={handleTogglePenStepUses}
            onTogglePenStepRemoved={handleTogglePenStepRemoved}
            onMovePenStep={handleMovePenStep}
            onRestorePenStep={handleRestorePenStep}
          />
        </div>

        <aside className="notebook-log" aria-label="Batch">
          <BatchRow
            version={version}
            catalog={catalog}
            batches={batches}
            openBatch={openBatch}
            mode={mode}
            draft={draft}
            fieldErrors={fieldErrors}
            invalidFieldTarget={invalidFieldTarget}
            blockedDateMessage={blockedDateMessage}
            churnDateRequired={isChurnDateRequired(amendBaseline)}
            blockedDateAttempt={blockedDateAttempt}
            addTastingAttempt={addTastingAttempt}
            amendOpener={amendOpener}
            recordOpener={recordOpener}
            formStatus={formStatus}
            tastingStatus={tastingStatus}
            recordStatus={recordStatus}
            pendingUndo={pendingUndo}
            restoreAttempt={restoreAttempt}
            removeTastingAttempt={removeTastingAttempt}
            batchSaveAction={batchSaveAction}
            focusBatchOnMount={arrivalRef.current && focusBatchOnMount}
            focusBatchAttempt={focusBatchAttempt}
            quietOpen={quietOpen}
            onChangeRecordField={handleChangeRecordField}
            onChangeSegment={handleChangeSegment}
            onClearSegment={handleClearSegment}
            onChangeMarkOne={handleChangeMarkOne}
            onClearMarkOne={handleClearMarkOne}
            onChangeRecordMark={handleChangeRecordMark}
            onClearAxisMark={handleClearAxisMark}
            onChangeDefect={handleChangeDefect}
            onToggleDeclaredDefect={handleToggleDeclaredDefect}
            onRemoveTasting={handleRemoveTasting}
            onUndoRemove={handleUndoRemove}
            onAddTasting={handleAddTasting}
            openPen={openPen}
            onStartAmending={handleStartAmending}
            onCancelRecording={handleCancelRecording}
            onSaveBatch={handleSaveBatch}
            onStartRecording={handleStartRecording}
            foldsOpen={!belowDesktop}
            batchOpen={batchOpen}
            onToggleBatch={toggleBatch}
            recordingLocked={editState === 'editing' || planHeld}
            correctHeld={planHeld}
          />
        </aside>
      </div>
    </div>
  );
}
