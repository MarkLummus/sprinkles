import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { repository } from '../store/repository.js';
import { draftMatchesEdit } from '../domain/draft.js';
import { firstVersionRefusal } from '../domain/firstVersion.js';
import { draftFromVersion, editBase, editBaseWords } from '../domain/creationSave.js';
import { normalizeCreateDraft } from '../domain/creation.js';
import { normalizeAllocation } from '../domain/creationSteps.js';
import { notebookPath } from './notebookPaths.js';
import { useCatalog } from './CatalogContext.jsx';
import { CreationPage } from './CreationPage.jsx';
import { RecipeNotFound } from './RecipePage.jsx';
import { claimDraft, penKey, registerOpenPen } from './openPens.js';
import { flushAllKeptDrafts, refusedEditAct } from './useKeptDraft.js';
import { PageNoticeContext } from './PageNotice.jsx';
import { useSyncNotice } from './useSyncNotice.js';

// The base keys a kept edit carries, as they are: one kept by an earlier build has fewer, or none.
const keptBase = (record) =>
  Object.fromEntries(['baseFingerprint', 'baseVersion', 'baseWords'].filter((key) => key in record).map((key) => [key, record[key]]));

// The /notebook/:recipeId/:versionId/edit wrapper (Phase 11, STRUCT-04, D-01,
// D-06): opens the creation editor over a saved first version that has no batch
// and no child. Like CreationRoute it reads in a component effect, not a route
// loader (the router is built before the store seeds), once per address.
//
// It decides from what it reads, and deletes nothing, ever (D-06: a kept edit
// is the maker's work and only its own Cancel, its own clean return and a
// successful Save-over end it):
//   - an unknown version, a version of another recipe or an unknown recipe
//     renders RecipeNotFound;
//   - a kept draft that is not an edit (a pen's) replaces the address with the
//     version's page, touching nothing;
//   - a kept edit draft opens the editor on it, with the version's refusal (if
//     any) already standing under Save: a version that gained a batch or a
//     later version stays reachable until Cancel. A kept edit whose version was
//     saved over since it began, or that was kept before edits carried a base,
//     opens with 'changed' standing under Save, and Save is refused, never
//     re-based (WR-02). A rename since then is no such change: a name or a
//     description the maker did not touch takes the newest one, and the edit
//     goes on from there (editBaseWords, withNewestWords);
//   - no kept edit and a version that can no longer be edited replaces the
//     address with the page;
//   - otherwise the editor opens on what the saved version means.
//
// Before it reads it claims the version's one pen (openPens.js), as every pen of
// the version does, and holds it for as long as it is mounted. With the pen open
// in another tab the address is replaced with the page, which says so: a look at
// the kept draft, which writes and deletes nothing, picks the sentence.
export function EditRoute() {
  const { recipeId, versionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { catalog } = useCatalog();
  const [found, setFound] = useState(null);

  // The edit is a pen for as long as the route is mounted: a change pulled from another device for this version or its
  // recipe, the two records its Save writes, waits until the route closes (SYNC-06). A batch of the version is not
  // held, so a new batch that lands makes Save refused with the existing EDIT_HAS_BATCH words (Mark, 2026-12-18). The
  // registration is let go after the close has finished writing, so the held change never meets the Cancel's draft
  // delete still out (Q5).
  useEffect(() => {
    const unregisterVersion = registerOpenPen(penKey('versions', versionId));
    const unregisterRecipe = registerOpenPen(penKey('recipes', recipeId));
    const unregister = () => {
      unregisterVersion();
      unregisterRecipe();
    };
    return () => {
      flushAllKeptDrafts().then(unregister, unregister);
    };
  }, [recipeId, versionId]);

  // The route speaks through CreationPage's own notice, the one the edit route has, so no second notice is drawn:
  // CreationPage registers its announce here, this keeps it in a ref and hands it on to the Shell's registrar (the
  // Shell still owns the notice as before), and the sync notice announces through the ref (K67, E26).
  const registerOuter = useContext(PageNoticeContext);
  const announceRef = useRef(null);
  const registerNotice = useCallback(
    (announce) => {
      announceRef.current = announce;
      const release = registerOuter(announce);
      return () => {
        if (announceRef.current === announce) announceRef.current = null;
        if (typeof release === 'function') release();
      };
    },
    [registerOuter],
  );
  const say = useCallback((message) => announceRef.current?.(message), []);
  useSyncNotice({ recipeId, penOpen: true, announce: say });

  useEffect(() => {
    let cancelled = false;
    let claim = null;
    // The button that met the kept edit on the version's page: used once, then dropped from the entry's state.
    const asked = location.state?.asked ?? null;
    setFound(null);
    claimDraft(versionId)
      .then(async (claimed) => {
        claim = claimed;
        if (cancelled) claim?.();
        if (cancelled || claim) return;
        const act = await refusedEditAct(versionId);
        if (cancelled) return;
        cancelled = true;
        navigate(notebookPath(recipeId, versionId), { replace: true, state: { asked: { act } } });
      })
      .then(() =>
        cancelled ? [] : Promise.all([
          repository.getVersion(versionId),
          repository.getRecipe(recipeId),
          repository.listVersions(),
          repository.getAllBatches(),
          repository.getDraft(versionId),
        ]),
      )
      .then(([version, recipe, versions, batches, draft]) => {
        if (cancelled) return;
        if (!version || version.recipeId !== recipeId || !recipe) {
          setFound({ notFound: true });
          return;
        }
        const keptEdit = draft && draftMatchesEdit(draft) ? draft : null;
        if (draft && draft.kind !== 'edit') {
          navigate(notebookPath(recipeId, versionId), { replace: true });
          return;
        }
        const refusal = firstVersionRefusal({ version, versions, batches });
        if (!keptEdit && refusal !== null) {
          navigate(notebookPath(recipeId, versionId), { replace: true });
          return;
        }
        const seed = normalizeAllocation(normalizeCreateDraft(draftFromVersion(version, recipe, catalog.styles)));
        // The recipe's words the kept edit began from; null when the version was saved over since, or that cannot be told.
        const baseWords = keptEdit && editBaseWords(keptEdit, seed, version);
        const baseChanged = keptEdit !== null && baseWords === null;
        if (asked) navigate({ pathname: location.pathname }, { replace: true, state: null });
        setFound({
          asked,
          version,
          recipe,
          seed,
          keptEdit,
          refusal: keptEdit ? (refusal ?? (baseChanged ? 'changed' : null)) : null,
          baseWords,
          // A refused edit keeps its own base; any other goes on from the seed.
          base: baseChanged ? keptBase(keptEdit) : editBase(seed, version),
        });
      })
      .catch(() => {
        if (!cancelled) navigate(notebookPath(recipeId, versionId), { replace: true });
      });
    return () => {
      cancelled = true;
      if (claim) flushAllKeptDrafts().then(claim, claim);
    };
  }, [recipeId, versionId]);

  if (found === null) return null;
  if (found.notFound) return <RecipeNotFound />;
  const { asked, version, recipe, seed, keptEdit, refusal, baseWords, base } = found;
  return (
    <PageNoticeContext value={registerNotice}>
      <CreationPage
        key={versionId}
        record={keptEdit ?? { versionId, kind: 'edit', payload: seed }}
        mode="edit"
        cleanPayload={seed}
        stored={{ version, recipe }}
        closedReason={refusal}
        baseWords={baseWords}
        base={base}
        justStarted={false}
        asked={asked}
      />
    </PageNoticeContext>
  );
}
