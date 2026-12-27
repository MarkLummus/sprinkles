import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { repository } from '../store/repository.js';
import { firstVersionRefusal, keptEditBase } from '../domain/firstVersion.js';
import { editBase, editSeed } from '../domain/creationSave.js';
import { editPath, notebookPath } from './notebookPaths.js';
import { useCatalog } from './CatalogContext.jsx';
import { CreationPage } from './CreationPage.jsx';
import { editorForm } from './CreationRoute.jsx';
import { usePlace } from './placeContext.js';
import { RecipeNotFound } from './RecipePage.jsx';
import { claimDraft, penKey, registerOpenPen } from './openPens.js';
import { flushAllKeptDrafts, refusedEditAct } from './useKeptDraft.js';
import { PageNoticeContext } from './PageNotice.jsx';
import { useSyncNotice } from './useSyncNotice.js';

// The /notebook/:recipeId/:versionId/edit wrapper (Phase 11, STRUCT-04, D-01,
// D-06): opens the creation editor over a saved first version that has no batch
// and no child. Like CreationRoute it reads in a component effect, not a route
// loader (the router is built before the store seeds), once per address.
//
// It decides from what it reads, and deletes nothing, ever (D-06: a kept edit
// is the maker's work and only its own Cancel, its own clean return, a
// successful Save-over and the page's Discard end it):
//   - an unknown version, a version of another recipe or an unknown recipe
//     renders RecipeNotFound, and a kept edit of it stays where it is;
//   - a kept draft that cannot be opened here (keptEditBase: a pen's, a
//     damaged edit, one whose version gained a batch or a later version or was
//     saved over since it began, or kept before edits carried a base) replaces
//     the address with the version's page, which shows its words (TR_Draft).
//     The move carries no state, so the page moves back only on a press. A
//     rename since it began is no such change: a name or a description the
//     maker did not touch takes the newest one, and the edit goes on from there
//     (editBaseWords, withNewestWords);
//   - no kept edit and a version that can no longer be edited replaces the
//     address with the page;
//   - otherwise the editor opens on what the saved version means.
// So the editor never opens refused; a version that moves under an open editor
// is refused at Save, inside the transaction.
//
// First it takes the editing place (17.1): one window of a browser has a form open. Refused, it claims nothing; an
// address that would open an editor goes to the version's page with the Shell's notice, and Use it here comes back.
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
  const place = usePlace();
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
    let claiming = null;
    // The button that met the kept edit on the version's page: used once, then dropped from the entry's state.
    const asked = location.state?.asked ?? null;
    const at = notebookPath(recipeId, versionId);
    setFound(null);
    const form = editorForm({
      navigate,
      at,
      here: editPath(recipeId, versionId),
      close: () => setFound(null),
      // The claim is let go after the last write, also one still being asked for, and after a Save that is out.
      unclaim: (saving) => claiming && claiming.then((claim) => claim && Promise.resolve(saving).then(flushAllKeptDrafts).then(claim, claim)),
    });
    const placing = place.take(form);
    // The claim first, then the place: a window let in sooner would be refused by the claim.
    const give = () => placing.then((release) => release?.());
    const away = (state) => {
      form.end();
      navigate(at, { replace: true, state });
    };

    async function open() {
      const release = await placing;
      if (form.over) return;
      if (release) {
        claiming = claimDraft(versionId);
        const claim = await claiming;
        if (form.over) return;
        if (!claim) {
          const act = await refusedEditAct(versionId);
          if (!form.over) away({ asked: { act } });
          return;
        }
      }
      const [version, recipe, versions, batches, draft] = await Promise.all([
        repository.getVersion(versionId),
        repository.getRecipe(recipeId),
        repository.listVersions(),
        repository.getAllBatches(),
        repository.getDraft(versionId),
      ]);
      if (form.over) return;
      const { styles } = catalog;
      if (!version || version.recipeId !== recipeId || !recipe) {
        // No editor here: the claim and the place go back at once.
        Promise.resolve(form.end()).then(give);
        setFound({ notFound: true });
        return;
      }
      // The recipe's words the kept edit began from; null with none kept, or with one that cannot be opened here.
      const baseWords = draft ? keptEditBase(draft, { version, recipe, versions, batches, styles }) : null;
      if (draft ? baseWords === null : firstVersionRefusal({ version, versions, batches }) !== null) {
        away();
        return;
      }
      // Offered only here: an address that opens no editor offers nothing.
      if (!release) {
        place.refused(form.again, { pressed: false, at });
        away();
        return;
      }
      const seed = editSeed(version, recipe, styles);
      if (asked) navigate({ pathname: location.pathname }, { replace: true, state: null });
      setFound({
        asked,
        version,
        recipe,
        seed,
        keptEdit: draft ?? null,
        baseWords,
        base: editBase(seed, version),
        form,
      });
    }
    open().catch(() => {
      if (!form.over) away();
    });
    return () => {
      // Flushed in the cleanup itself where there is no claim to wait for, while the editor's writer is still listed.
      (form.end() ?? flushAllKeptDrafts()).then(give, give);
    };
    // One opening an address; another would drop the open form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId, versionId]);

  if (found === null) return null;
  if (found.notFound) return <RecipeNotFound />;
  const { asked, version, recipe, seed, keptEdit, baseWords, base, form } = found;
  return (
    <PageNoticeContext value={registerNotice}>
      <CreationPage
        key={versionId}
        record={keptEdit ?? { versionId, kind: 'edit', payload: seed }}
        mode="edit"
        cleanPayload={seed}
        stored={{ version, recipe }}
        baseWords={baseWords}
        base={base}
        justStarted={false}
        asked={asked}
        placeForm={form}
      />
    </PageNoticeContext>
  );
}
