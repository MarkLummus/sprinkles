import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { FieldFeedback } from './FieldFeedback.jsx';
import { recipeNameMessage, renamedRecipe, RECIPE_SAVE_ERROR } from '../domain/recipe.js';
import { Button } from './Button.jsx';
import { holdReturn, stripNewlines } from './oneLineField.js';
import { renameUpdateBlockedStatus, useHoldUpdate } from './shellUpdate.js';
import { sameRecord } from '../domain/canonical.js';
import { RENAME_ELSEWHERE_STATUS } from './draftNotice.js';
import { olderWindowHas, penKey } from './openPens.js';
import { usePlace, usePlaceWhile } from './placeContext.js';

// RecipeBand (03.5-04 Task 1, D-12): the band's recipe column — the recipe
// record's own name and description, and Rename edited inline, Cancel
// first then Save. Save writes the recipe record through the seam at
// once: no version, no Why, no fork, and no saved Sheet is touched —
// Rename works whether or not the pen is open, so this component owns its
// own open/error/saving state entirely rather than reading any of it from
// RecipePage. No destination caption (decisions_recorded 8).
//
// initiallyRenaming/initialError are test-only seams (RecipeBand.test.jsx)
// for driving the open/blocked states through renderToStaticMarkup, which
// runs no effects and no interaction.
//
// formRef holds the open form as it stands, with `changed` when a field differs
// from what it was filled with, and null once the form is closed. When a pen moves
// the maker to another address of the recipe, the page there gets it back as
// `carried` and opens the form as it was, so what was typed is not lost.
//
// The open form holds the editing place (17.1). It keeps no draft, so a window that loses the place keeps the form and
// its words, and only its Save is held; `readStored` answers the recipe as the store has it now. An opening form asks
// it once, since the page may not have read the recipe again. What answers later
// (a lock, a Save, a press that waited behind the notice) reads refs, never the values of the render that asked.
export function RecipeBand({
  recipe,
  onSave,
  readStored = async () => recipe,
  onPageStatus = () => {},
  onRenamingChange = () => {},
  formRef = { current: null },
  carried = null,
  initiallyRenaming = false,
  initialError = null,
}) {
  const [renaming, setRenaming] = useState(initiallyRenaming || carried !== null);
  const [fields, setFields] = useState(carried?.fields ?? { name: recipe.name, description: recipe.description });
  const [error, setError] = useState(initialError);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const nameFieldRef = useRef(null);
  const renameButtonRef = useRef(null);
  // The recipe the form's fields were filled from: the prop at mount and again at each opening. The save is built
  // on this one and handed over as the recipe the form read, for the store to check against (plan 17-09, F1).
  const filledFromRef = useRef(carried?.filledFrom ?? recipe);
  const filled = filledFromRef.current;
  const changed = renaming && (fields.name !== filled.name || fields.description !== filled.description);
  formRef.current = renaming ? { fields, filledFrom: filled, changed } : null;
  const place = usePlace();
  const recipeRef = useRef(recipe);
  recipeRef.current = recipe;
  const fieldsRef = useRef(fields);
  fieldsRef.current = fields;
  // Which opening of the form stands, 0 when it is closed; and whether it came from another address.
  const openRef = useRef(renaming ? 1 : 0);
  const openingsRef = useRef(1);
  const carriedRef = useRef(carried !== null);
  const formNodeRef = useRef(null);
  // The Save under way, and a Save pressed that has not got through yet.
  const savingRef = useRef(null);
  const pressedRef = useRef(false);

  const isChanged = () => {
    const from = filledFromRef.current;
    return fieldsRef.current.name !== from.name || fieldsRef.current.description !== from.description;
  };

  // Tells the page while the Rename form is open, so a change pulled from another device waits for it (plan 17-12,
  // K64). The cleanup says it is closed when the form closes or the band goes.
  useEffect(() => {
    onRenamingChange(renaming);
    return () => onRenamingChange(false);
  }, [renaming, onRenamingChange]);

  // Update would reload over text the form holds and the store does not (bug-update-discards-rename).
  useHoldUpdate(changed ? renameUpdateBlockedStatus(filled.name) : null);

  // A blocked Save (a blank name) refocuses the name field — mirrors the
  // versionLineBlockedAttempt precedent (Headnote.jsx/VersionRow.jsx),
  // simplified: this component owns its own error state directly, so the
  // error value itself is the re-focus signal rather than an attempt
  // counter threaded from a parent.
  useEffect(() => {
    if (error) nameFieldRef.current?.focus();
  }, [error]);

  function close() {
    openRef.current = 0;
    setRenaming(false);
    setError(null);
    setStatus('');
  }

  // A form opened since stands: opening over it would empty it.
  function open() {
    if (openRef.current) return;
    openingsRef.current += 1;
    const mine = openingsRef.current;
    openRef.current = mine;
    carriedRef.current = false;
    const read = recipeRef.current;
    filledFromRef.current = read;
    setFields({ name: read.name, description: read.description });
    setError(null);
    setStatus('');
    setRenaming(true);
    // Another window's Save may have changed the recipe since this page read it: the stored one is taken while
    // nothing is typed. A read that fails changes nothing.
    readStored().then(
      (stored) => {
        if (!stored || openRef.current !== mine || isChanged() || sameRecord(stored, filledFromRef.current)) return;
        filledFromRef.current = stored;
        setFields({ name: stored.name, description: stored.description });
      },
      () => {},
    );
    olderWindowHas(penKey('recipes', read.id)).then((older) => {
      if (!older || openRef.current !== mine) return;
      onPageStatus(RENAME_ELSEWHERE_STATUS);
      if (isChanged()) return;
      flushSync(close);
      renameButtonRef.current?.focus();
    });
  }

  const handleOpen = () => place.press(open);

  function handleCancel() {
    // Closed at once, so that the button is on the page to take the focus.
    flushSync(close);
    renameButtonRef.current?.focus();
  }

  const retake = usePlaceWhile(renaming, {
    saving: () => savingRef.current,
    untouched: async () => sameRecord(await readStored(), filledFromRef.current),
    // Another window has the place.
    putAway() {
      if (!openRef.current) return null;
      const done = Promise.resolve();
      if (isChanged()) {
        const again = () => {
          retake();
          nameFieldRef.current?.focus();
        };
        return { kind: 'typed', again, done };
      }
      const inside = formNodeRef.current?.contains(document.activeElement);
      flushSync(close);
      if (inside) renameButtonRef.current?.focus();
      return { kind: 'empty', again: handleOpen, done };
    },
    // Another window had it all along.
    refused() {
      if (isChanged() || carriedRef.current) {
        place.refused(() => retake(), { pressed: false });
        return;
      }
      flushSync(close);
      place.refused(handleOpen, { pressed: true, back: () => renameButtonRef.current });
    },
  });

  // Runs with the place held. It reads the form as it is now, and does nothing for one that has closed since.
  function save(mine) {
    if (openRef.current !== mine || savingRef.current) return savingRef.current;
    const typed = fieldsRef.current;
    const message = recipeNameMessage(typed.name);
    if (message) {
      setError(message);
      return null;
    }
    setError(null);
    setStatus('');
    setSaving(true);
    const filledFrom = filledFromRef.current;
    savingRef.current = Promise.resolve(onSave(renamedRecipe(filledFrom, typed), filledFrom)).then(
      () => {
        savingRef.current = null;
        setSaving(false);
        if (openRef.current !== mine) return;
        // Closed at once, so that the place is given back before anyone who waits for this Save goes on.
        flushSync(close);
        renameButtonRef.current?.focus();
      },
      () => {
        savingRef.current = null;
        setSaving(false);
        setStatus(RECIPE_SAVE_ERROR);
      },
    );
    return savingRef.current;
  }

  function handleSave() {
    const message = recipeNameMessage(fields.name);
    if (message) {
      setError(message);
      return;
    }
    if (pressedRef.current) return;
    pressedRef.current = true;
    const mine = openRef.current;
    const through = () => {
      pressedRef.current = false;
    };
    place.run(() => save(mine)).then(through, through);
  }

  return (
    <section className="notebook-recipe" aria-label="Recipe">
      {renaming ? (
        <div ref={formNodeRef} className="notebook-recipe__form">
          <label className="notebook-field">
            <span className="notebook-caption">Recipe name</span>
            <textarea
              ref={nameFieldRef}
              rows="1"
              className="ink-field"
              autoFocus
              disabled={saving}
              value={fields.name}
              aria-label="Recipe name"
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'recipe-name-field-error' : undefined}
              onChange={(event) => setFields((prev) => ({ ...prev, name: stripNewlines(event.target.value) }))}
              onKeyDown={holdReturn}
            />
            <FieldFeedback error={error} errorId="recipe-name-field-error" />
          </label>
          <label className="notebook-field">
            <span className="notebook-caption">Recipe description</span>
            <textarea
              className="prose-field"
              rows="3"
              disabled={saving}
              value={fields.description}
              aria-label="Recipe description"
              onChange={(event) => setFields((prev) => ({ ...prev, description: event.target.value }))}
            />
          </label>
          <p className="form-status" role="status" aria-live="polite">
            {status}
          </p>
          <div className="notebook-recipe__form-actions">
            <Button className="notebook-action--outline" disabled={saving} onClick={handleCancel}>
              Cancel
            </Button>
            <Button className="notebook-action" disabled={saving} onClick={handleSave}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="notebook-recipe__identity">
            <span aria-hidden="true" className="notebook-recipe__rail" />
            <h1 className="notebook-recipe__name">{recipe.name}</h1>
          </div>
          {recipe.description !== '' && <p className="notebook-recipe__description">{recipe.description}</p>}
          <Button ref={renameButtonRef} className="notebook-link" onClick={handleOpen}>
            Rename
          </Button>
        </>
      )}
    </section>
  );
}
