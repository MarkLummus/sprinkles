import { useEffect, useRef, useState } from 'react';
import { FieldFeedback } from './FieldFeedback.jsx';
import { recipeNameMessage, renamedRecipe, RECIPE_SAVE_ERROR } from '../domain/recipe.js';
import { Button } from './Button.jsx';
import { holdReturn, stripNewlines } from './oneLineField.js';
import { renameUpdateBlockedStatus, useHoldUpdate } from './shellUpdate.js';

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
// formRef holds the open form as it stands, or null. When a pen moves the maker
// to another address of the recipe, the page there gets it back as `carried` and
// opens the form as it was, so what was typed is not lost.
export function RecipeBand({ recipe, onSave, onRenamingChange = () => {}, formRef = { current: null }, carried = null, initiallyRenaming = false, initialError = null }) {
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
  formRef.current = renaming ? { fields, filledFrom: filledFromRef.current } : null;

  // Tells the page while the Rename form is open, so a change pulled from another device waits for it (plan 17-12,
  // K64). The cleanup says it is closed when the form closes or the band goes.
  useEffect(() => {
    onRenamingChange(renaming);
    return () => onRenamingChange(false);
  }, [renaming, onRenamingChange]);

  // Update would reload over text the form holds and the store does not (bug-update-discards-rename).
  const filled = filledFromRef.current;
  const changed = renaming && (fields.name !== filled.name || fields.description !== filled.description);
  useHoldUpdate(changed ? renameUpdateBlockedStatus(filled.name) : null);

  // A blocked Save (a blank name) refocuses the name field — mirrors the
  // versionLineBlockedAttempt precedent (Headnote.jsx/VersionRow.jsx),
  // simplified: this component owns its own error state directly, so the
  // error value itself is the re-focus signal rather than an attempt
  // counter threaded from a parent.
  useEffect(() => {
    if (error) nameFieldRef.current?.focus();
  }, [error]);

  function handleOpen() {
    filledFromRef.current = recipe;
    setFields({ name: recipe.name, description: recipe.description });
    setError(null);
    setStatus('');
    setRenaming(true);
  }

  function handleCancel() {
    setRenaming(false);
    setError(null);
    setStatus('');
    renameButtonRef.current?.focus();
  }

  function handleSave() {
    const message = recipeNameMessage(fields.name);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setStatus('');
    setSaving(true);
    const filledFrom = filledFromRef.current;
    Promise.resolve(onSave(renamedRecipe(filledFrom, fields), filledFrom))
      .then(() => {
        setSaving(false);
        setRenaming(false);
        renameButtonRef.current?.focus();
      })
      .catch(() => {
        setSaving(false);
        setStatus(RECIPE_SAVE_ERROR);
      });
  }

  return (
    <section className="notebook-recipe" aria-label="Recipe">
      {renaming ? (
        <div className="notebook-recipe__form">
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
