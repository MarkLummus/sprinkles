import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router';
import { repository } from '../store/repository.js';
import { activeWork } from '../domain/lastEvent.js';
import { blankCreateDraft, buildDraftRecord, draftMatchesCreate, newestDraft } from '../domain/draft.js';
import { creationTitle } from '../domain/creation.js';
import { RECIPE_NAME_TAKEN, recipeNameMessage, recipeNameTaken } from '../domain/recipe.js';
import { freshId } from '../domain/id.js';
import { editPath, notebookPath, NEW_RECIPE_PATH } from './notebookPaths.js';
import { batchCountWords, recipeCountWords, versionCountWords } from './countWords.js';
import { PAGE_LOAD_ERROR } from './RecipePage.jsx';
import { Button } from './Button.jsx';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { FieldFeedback } from './FieldFeedback.jsx';
import { stripNewlines, submitOnReturn } from './oneLineField.js';
import { useBelow724 } from './useBelowDesktop.js';
import { NEW_RECIPE_UPDATE_BLOCKED_STATUS, useHoldUpdate } from './shellUpdate.js';
import { usePlace, usePlaceWhile } from './placeContext.js';

export const DRAFT_DISCARDED_STATUS = 'Draft discarded.';

// The Notebook place (PLACE-02, sketch 012 notebook-place.html): the recipes,
// one row each, in Home's own order. Since Phase 10 it also starts a recipe:
// New recipe at the end of the title row opens the entry (a name, Cancel and
// Start), and a kept creation shows as a draft row with Resume. Below 724 the
// jobs a phone does not do are left out of the markup (PHONE-01, CONTRACT
// section 3 and section 11 number 4): New recipe, Resume and Resume editing.
//
// Each of those three asks the editing place first (17.1): one window of a browser has a form open. So does the name
// form while it is drawn, and its Start.
export function NotebookPlace() {
  // Shell.jsx increments this after a successful import, so the list reloads
  // what the import just wrote (the same context Home and Search read).
  const storeRevision = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const below724 = useBelow724();
  const place = usePlace();
  const [notice, announce] = usePageNotice();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  // The kept create draft the place draws as a row (null for none). The read
  // at load sets it, and so does Start's re-read when a creation is kept.
  const [draft, setDraft] = useState(null);
  // The recipes holding a kept edit draft: recipe id to the id of the version it
  // is kept on (D-05). The Notebook only reads them; it deletes no draft (D-06).
  const [editing, setEditing] = useState(() => new Map());
  // Start's lifetime. startingRef is set while a Start is out, so a second
  // press writes nothing. withdrawnRef is set by the entry's Cancel, and
  // mountedRef is cleared when the place is left: either one stops the move
  // into the editor when the write resolves (D-04: the write itself stands).
  const startingRef = useRef(false);
  const withdrawnRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    Promise.all([repository.getAll(), repository.getAllBatches(), repository.listRecipes(), repository.listDrafts()])
      .then(([versions, batches, recipes, drafts]) => {
        if (cancelled) return;
        // One create draft is kept at a time (decision 10): the newest is the
        // row. A plan or record draft is not a creation and shows no row.
        setDraft(newestDraft(drafts.filter(draftMatchesCreate)) ?? null);
        // Every kept edit draft whose version the Notebook holds, one that no
        // longer fits included: the edit route sends that one to its version's
        // page, which shows its words (TR_Draft).
        const kept = new Map();
        for (const record of drafts.filter((record) => record.kind === 'edit')) {
          const heldVersion = versions.find((candidate) => candidate.id === record.versionId);
          if (heldVersion) kept.set(heldVersion.recipeId, heldVersion.id);
        }
        setEditing(kept);
        setData({ versions, batches, recipes });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [storeRevision]);

  // Cancel in the creation editor lands here with the flag { discarded: true }
  // (a flag, never text: the words are this file's own constant). It is read
  // once and the entry's state replaced with null, so Back or a reload never
  // repeats the notice (the useRouteIntents pattern). The effect depends on the
  // state alone, so once it is null the effect has nothing left to read.
  useEffect(() => {
    if (location.state?.discarded !== true) return;
    announce(DRAFT_DISCARDED_STATUS);
    navigate({ pathname: location.pathname }, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // A read that fails under a list already shown keeps the list, and with it a name being typed (17.1-02).
  if (failed && data === null) {
    return (
      <>
        <PageNotice message={notice} />
        <div className="list-page place nb">
          <h1 className="place__title">Notebook</h1>
          <p className="place__note">{PAGE_LOAD_ERROR}</p>
        </div>
      </>
    );
  }
  // Until the read settles the page shows nothing but its title, so the
  // empty panel's words never flash over a store that holds recipes.
  if (data === null) {
    return (
      <>
        <PageNotice message={notice} />
        <div className="list-page place nb">
          <h1 className="place__title">Notebook</h1>
        </div>
      </>
    );
  }

  // Start (D-04, D-04b): one create draft is kept at a time. Re-read the
  // drafts first; when one exists, write nothing and draw its row with Resume
  // in place of the entry. Otherwise mint the ids, write a name-only create
  // draft, wait for the write, and only then open the editor. The write is
  // never withdrawn: a Cancel on the entry or a departure while it is out stops
  // only the move, and a place still shown draws the draft it wrote.
  async function handleStart(name) {
    if (startingRef.current) return;
    startingRef.current = true;
    withdrawnRef.current = false;
    try {
      const kept = newestDraft((await repository.listDrafts()).filter(draftMatchesCreate));
      if (kept) {
        setDraft(kept);
        // The entry hides its form for a Start that met a kept draft.
        return true;
      }
      const recipeId = freshId();
      const versionId = freshId();
      const record = buildDraftRecord({
        versionId,
        kind: 'create',
        payload: blankCreateDraft({ recipeId, versionId, name: name.trim() }),
        now: new Date().toISOString(),
      });
      await repository.saveDraft(record);
      if (!mountedRef.current) return;
      if (withdrawnRef.current) setDraft(record);
      // Drawn at once, so that the editor has the place before this Start lets go of it.
      else await navigate(NEW_RECIPE_PATH, { state: { started: true }, flushSync: true });
    } catch {
      if (mountedRef.current) announce(PAGE_LOAD_ERROR);
    } finally {
      startingRef.current = false;
    }
  }

  return (
    <>
      <PageNotice message={notice} />
      <NotebookList
        versions={data.versions}
        batches={data.batches}
        recipes={data.recipes}
        draft={draft}
        editing={editing}
        below724={below724}
        onStart={handleStart}
        onCancel={() => {
          withdrawnRef.current = true;
        }}
        onResume={() => place.press(() => navigate(NEW_RECIPE_PATH, { flushSync: true }))}
        onResumeEdit={(recipeId, versionId) => place.press(() => navigate(editPath(recipeId, versionId), { flushSync: true }))}
      />
    </>
  );
}

// The title row and, while the maker is starting a recipe, the entry under it
// (sketch 013 notebook-new-recipe.html, panels nA1 and nB1). New recipe is
// offered only while no draft is kept and the entry is closed. A draft that
// another window keeps while a name is typed here leaves the entry standing, the
// draft's row under it, until a Start meets that draft: the entry is then
// hidden, not closed, and comes back with its name when the draft has gone
// (17.1-02). With no word typed the entry gives way to the row. Opening moves
// focus to Name, and the entry's Cancel returns it to New recipe. Start is the
// form's submit button, so a click and Enter take the one path. Below 724 neither
// New recipe nor the entry is drawn (PHONE-01, bug-p12-start-after-narrowing-strands-draft):
// starting a recipe is a desk job, as the editor is (DeskOnly.jsx). An entry open
// as the window narrows leaves the page with what was typed kept, and is drawn
// again from 724 up.
//
// While it is drawn the entry holds the editing place (17.1). A name typed here
// is kept nowhere else, so in a window that has lost the place the entry stays
// with it, and Start asks for the place; with no word typed it closes.
function NotebookHead({ draft, recipes, below724 = false, onStart, onCancel }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  // Set when Start is pressed over a blank name; the next keystroke clears it.
  const [required, setRequired] = useState(false);
  // Set by a Start that met a kept draft; it goes with the draft.
  const [met, setMet] = useState(false);
  const nameRef = useRef(null);
  const newRef = useRef(null);
  const formRef = useRef(null);
  const returnFocusRef = useRef(false);
  const place = usePlace();
  // The name as the entry has it, null with none open, and which opening of the entry that is: a Start that waited for
  // the place reads both when it runs, so one pressed in an entry since closed starts nothing.
  const typedRef = useRef(null);
  typedRef.current = open ? name : null;
  const openingsRef = useRef(0);
  // The Start that is out.
  const startRef = useRef(null);
  // Set by New recipe, so that only a press is answered with a notice that takes the focus.
  const pressedRef = useRef(false);

  const drawn = open && (!draft || (name.trim() !== '' && !met));
  const shown = !below724 && drawn;

  useEffect(() => {
    if (!shown) pressedRef.current = false;
  }, [shown]);

  // A typed name holds Update while the entry holds it; a kept creation's row in its place does not.
  useHoldUpdate(drawn && name !== '' ? NEW_RECIPE_UPDATE_BLOCKED_STATUS : null);

  useEffect(() => {
    if (!draft) setMet(false);
  }, [draft]);

  useEffect(() => {
    if (open) {
      nameRef.current?.focus();
    } else if (returnFocusRef.current) {
      returnFocusRef.current = false;
      newRef.current?.focus();
    }
  }, [open]);

  function openEntry() {
    openingsRef.current += 1;
    pressedRef.current = true;
    setOpen(true);
  }

  function close() {
    setName('');
    setRequired(false);
    setMet(false);
    setOpen(false);
  }

  function handleCancel() {
    returnFocusRef.current = true;
    close();
    onCancel?.();
  }

  const retake = usePlaceWhile(shown, {
    saving: () => startRef.current,
    // Another window has the place.
    putAway() {
      if (typedRef.current === null) return null;
      if (typedRef.current.trim() !== '') {
        const again = () => {
          retake();
          nameRef.current?.focus();
        };
        return { kind: 'typed', again };
      }
      const inside = formRef.current?.contains(document.activeElement);
      flushSync(close);
      if (inside) newRef.current?.focus();
      return { kind: 'empty', again: () => place.press(openEntry) };
    },
    // Another window had it all along.
    refused() {
      if (typedRef.current?.trim()) {
        place.refused(() => retake(), { pressed: false });
        return;
      }
      const pressed = pressedRef.current;
      flushSync(close);
      if (pressed) place.refused(() => place.press(openEntry), { pressed: true, back: () => newRef.current });
    },
  });

  // Runs with the place held.
  function start(opening) {
    const typed = typedRef.current;
    if (startRef.current || typed === null || openingsRef.current !== opening) return startRef.current;
    if (recipeNameMessage(typed)) {
      setRequired(true);
      return null;
    }
    startRef.current = Promise.resolve(onStart?.(typed))
      .then((keptOne) => {
        if (keptOne) setMet(true);
      })
      .finally(() => {
        startRef.current = null;
      });
    return startRef.current;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (recipeNameMessage(name)) {
      setRequired(true);
      return;
    }
    const opening = openingsRef.current;
    place.run(() => start(opening));
  }

  // The one line under the field: the required sentence after a refused Start,
  // else the same-name warning (decisions 1 and 11), which never blocks.
  const line = required
    ? recipeNameMessage(name)
    : recipeNameTaken(recipes, name)
      ? RECIPE_NAME_TAKEN
      : null;

  return (
    <>
      <div className="nb__head">
        <h1 className="place__title">Notebook</h1>
        {!below724 && !draft && !open && (
          <Button ref={newRef} className="notebook-action" onClick={() => place.press(openEntry)}>
            New recipe
          </Button>
        )}
      </div>
      {shown && (
        <form ref={formRef} className="nb__new" aria-label="New recipe" onSubmit={handleSubmit}>
          <label className="notebook-field">
            <span className="notebook-caption">Name</span>
            <textarea
              ref={nameRef}
              rows="1"
              className="ink-field"
              autoComplete="off"
              value={name}
              aria-label="Name"
              aria-invalid={required ? 'true' : undefined}
              aria-describedby={line ? 'nb-new-name-error' : undefined}
              onChange={(event) => {
                setName(stripNewlines(event.target.value));
                setRequired(false);
              }}
              onKeyDown={submitOnReturn}
            />
            <FieldFeedback error={line} errorId="nb-new-name-error" />
          </label>
          <div className="nb__new-actions">
            <Button className="notebook-action--outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" className="notebook-action">
              Start
            </Button>
          </div>
        </form>
      )}
    </>
  );
}

// The kept creation's row (sketch 013 panels nE1 and nD2): the rail, the name
// as text ('Untitled' while blank, D-08c), 'draft' and Resume. It is not a
// recipe, so the count never counts it. The name is a React text child: stored
// text never reaches the page as markup. Below 724 Resume is left out of the
// markup (PHONE-01, CONTRACT section 3).
function NotebookDraftRow({ draft, below724 = false, onResume }) {
  return (
    <ul className="nb__drafts">
      <li className="nb__draft">
        <span className="nb__rail" aria-hidden="true" />
        <h2 className="nb__name">{creationTitle(draft.payload.name)}</h2>
        <p className="nb__meta">
          <span>draft</span>
        </p>
        {!below724 && (
          <span className="nb__draft-act">
            <Button className="notebook-action--outline" onClick={onResume}>
              Resume
            </Button>
          </span>
        )}
      </li>
    </ul>
  );
}

// The page over plain props, so it is testable without driving the fetch
// effect (the convention RecipeRows and HomeBody set). Every name and
// description is a React text child: stored text never reaches the page as
// markup (T-09-06).
export function NotebookList({ versions, batches = [], recipes = [], draft = null, editing = new Map(), below724 = false, onStart, onCancel, onResume, onResumeEdit }) {
  const work = activeWork(versions, batches, recipes);
  if (work.length === 0) {
    return (
      <div className="list-page place nb">
        <NotebookHead draft={draft} recipes={recipes} below724={below724} onStart={onStart} onCancel={onCancel} />
        {draft && <NotebookDraftRow draft={draft} below724={below724} onResume={onResume} />}
        <p className="place__note">No recipes yet.</p>
      </div>
    );
  }
  const descriptions = new Map(recipes.map((recipe) => [recipe.id, recipe.description]));
  return (
    <div className="list-page place nb">
      <NotebookHead draft={draft} recipes={recipes} below724={below724} onStart={onStart} onCancel={onCancel} />
      {draft && <NotebookDraftRow draft={draft} below724={below724} onResume={onResume} />}
      <p className="nb__count">{recipeCountWords(work.length)}</p>
      <ul className="nb__list">
        {work.map((entry) => {
          const description = descriptions.get(entry.id);
          // A kept edit on this recipe: the row gains Resume editing (D-05, no
          // separate draft row for it). Below 724 the row reads as any other
          // (PHONE-01, CONTRACT section 11 number 4): no Resume editing, no
          // resume styling.
          const editVersionId = below724 ? undefined : editing.get(entry.id);
          return (
            <li key={entry.id} className={editVersionId ? 'nb__row nb__row--resume' : 'nb__row'}>
              <span className="nb__rail" aria-hidden="true" />
              <h2 className="nb__name">
                <Link to={notebookPath(entry.id, entry.latestVersion.id)} tabIndex={0}>
                  {entry.name}
                </Link>
              </h2>
              {typeof description === 'string' && description.trim() !== '' && (
                <p className="nb__desc">{description}</p>
              )}
              <p className="nb__meta">
                <span>{versionCountWords(entry.versions.length)}</span>
                <span className="nb__dot" aria-hidden="true">·</span>
                <span>{batchCountWords(entry.batches.length)}</span>
              </p>
              {editVersionId && (
                <span className="nb__row-act">
                  <Button className="notebook-action--outline" onClick={() => onResumeEdit?.(entry.id, editVersionId)}>
                    Resume editing
                  </Button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
