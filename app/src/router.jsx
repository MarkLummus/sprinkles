import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createBrowserRouter, useBlocker, useLocation, useNavigate, useParams } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { RecipeList } from './ui/RecipeList.jsx';
import { RecipePage } from './ui/RecipePage.jsx';
import { Shell } from './ui/Shell.jsx';
import { Placeholder } from './ui/Placeholder.jsx';
import { SheetCodeSearch } from './ui/SheetCodeSearch.jsx';
import { NotebookPlace } from './ui/NotebookPlace.jsx';
import { IngredientsPlace } from './ui/IngredientsPlace.jsx';
import { PrintSheetForRoute } from './ui/PrintSheet.jsx';
import { NotebookLatestRedirect, LegacyRecipeRedirect } from './ui/NotebookRedirects.jsx';
import { CreationRoute } from './ui/CreationRoute.jsx';
import { EditRoute } from './ui/EditRoute.jsx';
import { PageNoticeContext } from './ui/PageNotice.jsx';
import { DeskOnly } from './ui/DeskOnly.jsx';
import { ComponentsPage } from './ui/ComponentsPage.jsx';
import { PrivacyPage } from './ui/PrivacyPage.jsx';
import { ThisDevicePage } from './ui/ThisDevicePage.jsx';
import { NotFoundPage } from './ui/NotFoundPage.jsx';
import { penKey, registerOpenPen } from './ui/openPens.js';
import { flushAllKeptDrafts } from './ui/useKeptDraft.js';
import { useSyncNotice } from './ui/useSyncNotice.js';
import { useOtherWindow } from './ui/useOtherWindow.js';
import { repository } from './store/repository.js';

// A different version, or a different batch of the same version, must be a
// different page instance (one-pen-rule-leaks.md Evidence 8-9). React
// Router's _renderMatches builds the rendered route element with no key of
// its own, so /notebook/r/A -> /notebook/r/B reused the same RecipePage
// instance and carried its mode, draft, amendingBatchId, tastingDraft and
// penDraft along with it. That silent carry is what turned two latent bugs
// into reachable failures: (a) amending version A's batch, landing on B,
// then pressing Save batch — amendingBatchId still names A's batch while
// `batches` has reloaded to B's, so `batches.find` returns undefined and
// recordAmendment throws reading `amendedAt` off it; (b) developing
// version A, landing on sibling B, then pressing Save as new version —
// siblings share row ids because createChildVersion clones the parent's
// rows including their ids, so buildPenFields finds a draft row for every
// row of B and silently writes a child OF B carrying A's grams, method,
// headnote and authored notes, with no error at all. A key built from the
// route's own recipeId, versionId and batchId makes both paths
// unreachable by any route, including the browser's own back and forward
// buttons, which no disabled link could ever guard — this is D-UAT-2's
// reset backstop, not its in-app navigation policy (that is 03-07's
// scope). The wrapper does nothing else: no state, no fetch, just the
// parameters and the key.
export function RecipePageForRoute({ leaveRef }) {
  const { recipeId, versionId, batchId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const savedHandledRef = useRef(false);
  const [pageStatus, setPageStatus] = useState('');
  const pageStatusTimerRef = useRef(null);
  const [penOpen, setPenOpen] = useState(false);
  // The batch an open amend pen edits, or null for any other pen: an amend holds its batch, not its version.
  const [amendingBatchId, setAmendingBatchId] = useState(null);
  const onPenOpenChange = useCallback((open, amendedBatchId = null) => {
    setPenOpen(open);
    setAmendingBatchId(open ? amendedBatchId : null);
  }, []);
  // A Rename is no pen, but a pulled change must not land over what is typed in it.
  const [renaming, setRenaming] = useState(false);
  // The Rename form as it stands, null once closed. It is the recipe's and not the version's, so it stands outside the
  // keyed page and goes along to any address of the recipe.
  const renameFormRef = useRef(null);
  const registerPageNotice = useContext(PageNoticeContext);

  useEffect(
    () => () => {
      if (pageStatusTimerRef.current) clearTimeout(pageStatusTimerRef.current);
    },
    [],
  );

  // This region belongs to the routed page shell, outside the keyed
  // RecipePage. It therefore survives /recipe/parent -> /recipe/child and
  // can announce the save that caused that navigation.
  const announcePageStatus = useCallback((message, { persist = false } = {}) => {
    if (pageStatusTimerRef.current) clearTimeout(pageStatusTimerRef.current);
    setPageStatus(message);
    if (message && !persist) {
      pageStatusTimerRef.current = setTimeout(() => {
        setPageStatus((current) => (current === message ? '' : current));
      }, 5000);
    }
  }, []);

  // An open pen holds the record it edits (an amend pen its batch, any other pen its version) and Rename holds the
  // recipe, each by its `tbl:id` key, so a pulled change to that very record waits (SYNC-06, K64); a new batch or
  // another record lands at once. The registration is let go only
  // after the close has finished writing (a Cancel's draft delete included), so the held change never meets the
  // deleted draft still there (Q5).
  const holding = penOpen || renaming;
  useEffect(() => {
    if (!penOpen) return undefined;
    const unregister = registerOpenPen(amendingBatchId ? penKey('batches', amendingBatchId) : penKey('versions', versionId));
    return () => {
      flushAllKeptDrafts().then(unregister, unregister);
    };
  }, [penOpen, versionId, amendingBatchId]);
  useEffect(() => {
    if (!renaming) return undefined;
    const unregister = registerOpenPen(penKey('recipes', recipeId));
    return () => {
      flushAllKeptDrafts().then(unregister, unregister);
    };
  }, [renaming, recipeId]);

  // A change pulled from another device is told on the page it concerns, and the page is read again with the
  // revision this raises, only with no pen and no Rename open (SYNC-06, CLASH-02). It reads in place: the revision is
  // a prop and not part of the key, so the page keeps its scroll place, its folds and its focus.
  // The key the open pen or Rename holds (the same ones registered above) lets the hook tell a pen left for another
  // version (Save as new version) from one closed on the same version, so the change landing later says nothing on
  // the new version's page, where "Version saved." is the true sentence.
  const holdKey = penOpen
    ? amendingBatchId
      ? penKey('batches', amendingBatchId)
      : penKey('versions', versionId)
    : renaming
      ? penKey('recipes', recipeId)
      : null;
  const syncRevision = useSyncNotice({ recipeId, versionId, holdKey, penOpen: holding, announce: announcePageStatus });

  // Another window's kept draft reads the page again too (17.1-02). Its Save already does, above, at once and only for
  // its own recipe.
  // So does a form put away for another window (17.1).
  const [draftRevision, setDraftRevision] = useState(0);
  const readAgain = useCallback(() => setDraftRevision((current) => current + 1), []);
  useOtherWindow(repository, ({ drafts }) => {
    if (drafts) readAgain();
  });
  const pageRevision = syncRevision + draftRevision;

  // The route's own notice receives a creation's import refusal (D-10a), so the
  // Shell's fallback notice is never drawn on a recipe route.
  useEffect(() => registerPageNotice(announcePageStatus), [registerPageNotice, announcePageStatus]);

  // The landing after Save carries the enum word 'created' (or 'edited', after a
  // Save-over) in route state, never
  // text: the page says its own constant sentence (D-07, T-10-05's rule), which
  // clears after the notice's five seconds. The word is then dropped from the
  // entry's state once (a ref guards it under StrictMode), keeping what else the
  // state holds (focusVersion). The announcement itself may repeat: a simulated
  // remount clears the timer, and the repeat sets it again.
  const saved = location.state?.saved;
  useEffect(() => {
    if (saved !== 'created' && saved !== 'edited') return;
    announcePageStatus(saved === 'edited' ? CHANGES_SAVED_STATUS : RECIPE_SAVED_STATUS);
    if (savedHandledRef.current) return;
    savedHandledRef.current = true;
    const { saved: _consumed, ...rest } = location.state;
    navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: rest });
    // The landing word is the event; the address is read as it was then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  return (
    <>
      {/* The running head is gone (folded todo, 03.5-02 Task 3) — the App
          shell's own rail and wordmark are the way home now. This anchor
          is what remains of the band: a zero-height containing block for
          .page-status, positioned outside the keyed RecipePage so the
          notice survives the navigation a save causes. RecipePage stays a
          sibling AFTER this div, never inside it. */}
      <div className="page-status-anchor">
        <PageStatus message={pageStatus} />
      </div>
      <RecipePage
        key={`${recipeId}::${versionId}::${batchId ?? ''}`}
        revision={pageRevision}
        onPageStatus={announcePageStatus}
        onPenOpenChange={onPenOpenChange}
        onRenamingChange={setRenaming}
        onReadAgain={readAgain}
        renameFormRef={renameFormRef}
        leaveRef={leaveRef}
      />
    </>
  );
}

// The blocker stands here, since useBlocker needs a data router and many tests draw the page without one. The page
// answers for each move through leaveRef, true to stay. It is never proceeded or reset: the router asks again at the
// next move.
export function RecipeRoute() {
  const leaveRef = useRef(null);
  useBlocker(useCallback((move) => leaveRef.current?.(move) ?? false, []));
  return <RecipePageForRoute leaveRef={leaveRef} />;
}

export const RECIPE_SAVED_STATUS = 'Recipe saved.';
export const CHANGES_SAVED_STATUS = 'Changes saved.';

export function PageStatus({ message }) {
  return (
    <p className="page-status" role="status" aria-live="polite">
      {message}
    </p>
  );
}

// D-14: URL-addressable routes for the list and the recipe page now, so
// Phase 2's batch route and Phase 4's print route are additions, not a
// retrofit. D-09: every route now nests under the Shell layout route, so
// the rail and tools row render once and persist across navigation
// (RESEARCH.md Pattern 1). Task 1 adds the one placeholder route this
// task's rail reaches (Notebook); Task 2 adds the remaining destinations
// and the Search placeholder.
//
// 03.5-02: a version lives at /notebook/:recipeId/:versionId (and its
// batch sibling); /notebook/:recipeId replace-redirects to that recipe's
// latest version (D-14, added by Task 2). The old /recipe/:id and
// /recipe/:id/batch/:batchId addresses are kept indefinitely (D-16) —
// never deleted — and now resolve through LegacyRecipeRedirect, which
// reads the old id as a version id and replaces the address with the
// Notebook form.
export const router = createBrowserRouter([
  {
    Component: Shell,
    children: [
      { path: '/', Component: RecipeList },
      // Declared first so 'new' is never read as a recipe id (Phase 10 D-01).
      // PHONE-01: below 724 the address shows one line, not the editor.
      { path: '/notebook/new', element: <DeskOnly title="New recipe"><CreationRoute /></DeskOnly> },
      { path: '/notebook/:recipeId', Component: NotebookLatestRedirect },
      { path: '/notebook/:recipeId/:versionId', Component: RecipeRoute },
      { path: '/notebook/:recipeId/:versionId/batch/:batchId', Component: RecipeRoute },
      // D-04: the print route under the Notebook form. It renders the saved
      // version only (PrintSheet.jsx), so it prints a version and never
      // creates a batch (PRINT-05).
      { path: '/notebook/:recipeId/:versionId/print', Component: PrintSheetForRoute },
      // D-01: the edit route of a first version: the creation editor over the
      // saved version, until it has a batch or a child.
      // PHONE-01: below 724 the address shows one line, not the editor.
      { path: '/notebook/:recipeId/:versionId/edit', element: <DeskOnly title="Edit"><EditRoute /></DeskOnly> },
      // D-16: kept indefinitely, not deleted — the old id is a version id.
      { path: '/recipe/:id', Component: LegacyRecipeRedirect },
      { path: '/recipe/:id/batch/:batchId', Component: LegacyRecipeRedirect },
      { path: '/notebook', Component: NotebookPlace },
      { path: '/recipe-book', element: <Placeholder name="Recipe book" /> },
      { path: '/idea-log', element: <Placeholder name="Idea log" /> },
      { path: '/ingredients', Component: IngredientsPlace },
      { path: '/kitchen', element: <Placeholder name="Kitchen" /> },
      { path: '/search', Component: SheetCodeSearch },
      // Phase 13 (D-13): the component library's page, reached by address only; no link anywhere.
      { path: '/components', Component: ComponentsPage },
      // Phase 14 (POLICY-01, D-12): the privacy and network policy, reached from Home's foot link
      { path: '/privacy', Component: PrivacyPage },
      // Phase 16 (STORE-04, D-08): the page the bar's status item leads to; reached by that item and by
      // address, never from PLACES.
      { path: '/this-device', Component: ThisDevicePage },
      // Quick 261214-rny (sketch 021 decision 10): any address no route above names gets the not-found page
      // inside the Shell, so the bar stands and a device with no copy shows Getting your copy there.
      // react-router ranks this route below every other, so a notebook-form address that names no recipe
      // keeps RecipeNotFound.
      { path: '*', Component: NotFoundPage },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
