import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from './Button.jsx';
import { FieldFeedback } from './FieldFeedback.jsx';
import { RecipeSheet } from './RecipeSheet.jsx';
import { sheetView } from './sheetView.js';
import { DRAFT_KEPT_STATUS, useDraftWriter, useKeptDraft } from './useKeptDraft.js';
import { keptDraftStatus } from './draftNotice.js';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { PAGE_LOAD_ERROR } from './RecipePage.jsx';
import { useCatalog } from './CatalogContext.jsx';
import { IngredientPicker, NO_FILTERS } from './IngredientPicker.jsx';
import { CreationSetup } from './CreationSetup.jsx';
import { CreationSteps } from './CreationSteps.jsx';
import { moveFocusTarget, stepMoveWord } from './StepMoves.jsx';
import { useStructureWord } from './useAnnouncer.js';
import { holdReturn, stripNewlines } from './oneLineField.js';
import { repository } from '../store/repository.js';
import { NOTEBOOK_PLACE_PATH, notebookPath } from './notebookPaths.js';
import { freshId } from '../domain/id.js';
import {
  addStep,
  addTarget,
  groupRows,
  liveSteps,
  moveRow,
  moveStep,
  normalizeAllocation,
  placeRow,
  removeStep,
  removeTarget,
  rowLines,
  setLineGrams,
  setStepField,
  setTarget,
  toggleStepUses,
  UNPLACED_STEP,
} from '../domain/creationSteps.js';
import { displayNumbers } from '../domain/stepNumbers.js';
import { applyEditToVersion, buildCreation, creationSaveBlock, draftFromVersion, lineSaveMessages, sameCreateDraft, withNewestWords } from '../domain/creationSave.js';
import { blankCreateDraft } from '../domain/draft.js';
import {
  addNote,
  addRow,
  addRowAfter,
  creationSheetVersion,
  creationTitle,
  normalizeCreateDraft,
  removeNote,
  removeRow,
  updateNote,
} from '../domain/creation.js';

function doNothing() {}

// Whether the row an Add ingredient was pressed on is still where the picker was
// opened from (STRUCT-05): groupRows throws for a step that is not live, so the
// step's liveness is checked first and groupRows is never caught after.
function anchorHolds(draft, afterRowId, group) {
  if (afterRowId === null) return false;
  if (group !== UNPLACED_STEP && !liveSteps(draft).some((step) => step.n === group)) return false;
  return groupRows(draft, group).includes(afterRowId);
}

// Opening or moving the picker scrolls the page only as far as the picker needs, and
// never moves the row above the picker out from under the sticky header: the row
// directly above the picker is what stays in view (CONTRACT section 13; README
// decision 41). The top is the header's height, which the page reads as the
// root's scroll padding from 724 up.
function scrollPickerIntoView(name) {
  const place = name.closest('tr.ingredient-table__pick') ?? name.closest('.pick');
  const above = place?.previousElementSibling;
  if (!above) return;
  const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const by = Math.min(Math.max(0, place.getBoundingClientRect().bottom - window.innerHeight), above.getBoundingClientRect().top - top);
  if (by !== 0) window.scrollBy(0, by);
}

// The line the picker's opener stands on now. It is the line it was pressed on
// while the row still sits there. Otherwise it is the row's first line, because
// the row moved into or out of a step while the picker was open. When the row is
// gone it is the line as pressed, which is not drawn, so focus falls to the
// heading's Add ingredient. rowLines throws for a row that is not on the draft,
// so the row is checked first.
function openerLine(draft, rowId, group) {
  if (!draft.rows.some((row) => row.id === rowId)) return `${rowId}:${group}`;
  const steps = rowLines(draft, rowId).map((line) => line.step);
  return `${rowId}:${steps.includes(group) ? group : steps[0]}`;
}

// The refused Save's line under the Ingredients heading row, which Add ingredient
// and the picker's Name field are described by while it stands.
const NO_ROWS_ERROR_ID = 'create-no-rows-error';

// The field a refused Save puts focus on (D-11): found by the block's target kind,
// each mapped to the control the editor really draws, after the render that drew
// its message. A scale's card is found by the scale's place in the draft; the
// Kind radios are Segmented's, so the first radio stands for the kind.
function findRefusedField(page, target, draft, saveButton) {
  switch (target.kind) {
    case 'recipeName':
      return page.querySelector('textarea[aria-label="Recipe name"]');
    case 'versionName':
      return page.querySelector('textarea[aria-label="Version name"]');
    case 'ingredients':
      // Add ingredient, or, while the picker is open in its place, the picker's Name field.
      return (
        page.querySelector('.ingredient-table-region .mk-head-act') ??
        page.querySelector('.ingredient-table-region .pick .ing__filters textarea')
      );
    case 'line':
      return page.querySelector(`tr[data-line="${CSS.escape(`${target.rowId}:${target.step}`)}"] textarea`);
    case 'stepLeadIn':
      return page.querySelector(`li.mk-step[data-step="${target.n}"] [data-field="lead-in"]`);
    case 'stepInstruction':
      return page.querySelector(`li.mk-step[data-step="${target.n}"] textarea[aria-label^="Step "][aria-label$=", instruction"]`);
    case 'stepTarget': {
      const line = page.querySelector(`li.mk-step[data-step="${target.n}"] > .method-step__body > .method-step__targets`);
      const chip = line ? [...line.querySelectorAll(':scope > .target-chip')][target.index] : null;
      return chip?.querySelector(target.side === 'label' ? '.target-chip__label-field' : '.target-chip__value-field') ?? null;
    }
    case 'scaleField': {
      const card = page.querySelector(
        `section[aria-label="Scales"] .mk-card[aria-label="Scale ${draft.scales.findIndex((scale) => scale.key === target.key) + 1}"]`,
      );
      const selector = {
        name: 'textarea[aria-label="Name"]',
        low: 'textarea[aria-label="Low end"]',
        high: 'textarea[aria-label="High end"]',
        kind: 'input[type="radio"]',
      }[target.field];
      return card?.querySelector(selector) ?? null;
    }
    case 'problem':
      return page.querySelector(
        `section[aria-label="Problems"] .mk-card[aria-label="Problem ${target.index + 1}"] textarea[aria-label="Name"]`,
      );
    default:
      return saveButton;
  }
}

// The line under Save when a save fails (MAKE-10, D-19). The curly apostrophe
// is the one recipe.js's RECIPE_SAVE_ERROR uses.
export const RECIPE_CREATE_ERROR = 'Couldn’t save the recipe. Try again.';

// The lines under Save in edit mode (Phase 11, D-06): Claude's wording within
// the shape of the existing ones, for Mark in chat. A refusal from the store's
// Save-over transaction, or the one a kept edit opens with, names its reason.
export const EDIT_SAVE_ERROR = 'Couldn’t save the changes. Try again.';
export const EDIT_HAS_BATCH = 'This version has a batch now and can no longer be edited.';
export const EDIT_HAS_CHILD = 'This version has a later version now and can no longer be edited.';
// Save or cancel, not close: the other tab's kept draft outlives the tab (261208-06v).
export const EDIT_DRAFT_HELD = 'This version has a Next version or a batch open in another tab. Save or cancel it there, then save.';
export const EDIT_CHANGED = 'This version has changed and can no longer be edited.';
export const EDIT_CLOSED = 'This version can no longer be edited.';

function editRefusalLine(reason) {
  switch (reason) {
    case null:
    case undefined:
      return null;
    case 'has-batch':
      return EDIT_HAS_BATCH;
    case 'has-child':
      return EDIT_HAS_CHILD;
    case 'draft-held':
      return EDIT_DRAFT_HELD;
    case 'changed':
      return EDIT_CHANGED;
    default:
      return EDIT_CLOSED;
  }
}

// The creation editor (Phase 10, MAKE-05, sketch 013 creation-editor.html
// panel eA1): the band holds Recipe name and Recipe description in Rename's
// open form, and the ceremony form 'New recipe' holds the Version name and
// Cancel, then Save (Phase 11, MAKE-10). The kept draft is the create record the
// Notebook's Start wrote; useKeptDraft keeps it as typed.
// `record` is the stored create draft CreationRoute found; `justStarted` is
// true when the maker has just pressed Start, so 'Draft kept' is not announced.
//
// mode 'edit' (Phase 11, STRUCT-04) opens the same editor over a saved first
// version: `record` is the version's kept edit draft, or a seed built from the
// version; `cleanPayload` is that seed (an edit equal to it is not kept);
// `stored` is { version, recipe } as the edit route read them, the records
// Save-over expects to still be stored (Save re-checks inside the transaction);
// `baseWords` is the recipe name and description a kept edit began from, null
// when none is kept: a field that still says them shows cleanPayload's; `base` is the base keys this page's edit records carry, from
// the edit route (WR-02); `asked` is the button that met this kept edit, or null.
// `placeForm` is what the editing place asks of this opening (17.1, CreationRoute.jsx's editorForm).
export function CreationPage({ record, justStarted = false, mode = 'create', cleanPayload = null, stored = null, baseWords = null, base = null, asked = null, placeForm = null }) {
  // Hooks first, in this order, above any early return.
  const navigate = useNavigate();
  const [notice, announce] = usePageNotice();
  // Edit mode (STRUCT-04) keeps an 'edit' draft, a creation a 'create' one; the
  // writer's deletes name that family.
  const editing = mode === 'edit';
  const creationKind = editing ? 'edit' : 'create';
  // The seed of an Edit with none kept is no stored record: it has no time.
  const writer = useDraftWriter(record.versionId, creationKind, record.updatedAt ? record : null);
  // The editor never holds a payload as it was stored: a stored create draft
  // may hold only recipeId, versionId and name, so the first state and every
  // restore lay the payload over the blank one, then repair a draft whose uses
  // and portions disagree without losing a typed amount (normalizeAllocation).
  // A kept edit's untouched name and description are the recipe's newest.
  const opened = (payload) => {
    const draft = normalizeAllocation(normalizeCreateDraft(payload));
    return baseWords ? withNewestWords(draft, baseWords, cleanPayload) : draft;
  };
  const [createDraft, setCreateDraftState] = useState(() => opened(record.payload));
  const { catalog } = useCatalog();
  // Save (MAKE-10). savingRef is the lock and the gate in one: it is set before
  // the first await, so a second press does nothing, and setCreateDraft below
  // drops every change while it is set, so no keystroke typed after
  // buildCreation took its payload is accepted and then lost. `saving` is the
  // same fact for the render (Save reads Saving…, the fields and Cancel are
  // disabled). mountedRef lets a save that resolves after the maker left the
  // page navigate nowhere. Cancel takes the same lock while its delete is out
  // and keeps it until the page leaves, but it does not set `saving`, so the
  // screen shows no busy state; a failed delete gives it back.
  const savingRef = useRef(false);
  // The Save or Cancel that is out, and whether the editor was put away for another window (17.1): put away, neither
  // acts on the page it has left.
  const outRef = useRef(null);
  const putAwayRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Edit mode: why the version can no longer be edited, as the Save-over
  // transaction found it.
  const [editRefusal, setEditRefusal] = useState(null);
  // Once Save has been refused, the refusals are recomputed live from the draft,
  // so each message clears as its field is fixed (D-11). Each refused press
  // counts, so a press that changes nothing still renders and moves focus.
  const [saveAttempts, setSaveAttempts] = useState(0);
  const mountedRef = useRef(true);
  const saveButtonRef = useRef(null);
  const penOpenedAtRef = useRef(null);
  // Focus follows an add or a remove (MAKE-08): a handler leaves a request, and
  // the effect below acts on it after the render that drew its target, so focus
  // never goes to a control that is not there yet.
  const pageRef = useRef(null);
  const focusRequestRef = useRef(null);
  // The polite word for every structure change (D-14 to D-16): the region's
  // text is the latest sentence, form-scoped.
  const { structureWord, announceStructure } = useStructureWord();
  // The library is read once and shared by the picker and the Sheet's
  // projection (D-07). null until loaded; libraryFailed when the read rejects.
  const [library, setLibrary] = useState(null);
  const [libraryFailed, setLibraryFailed] = useState(false);
  // The picker is open, and the row just added holds focus in its grams field
  // until it is left. null is closed; open, it names the row the pick lands after
  // and the group that row was pressed in (null for the heading's, which adds at
  // the end), what opened it, and the Name and Category the maker has typed, which
  // live here so a picker drawn anew in another row keeps them. The picker stands as
  // the next row of the table after the line it names, at the end of the table, or in
  // its built place with no row (sketch 016 CONTRACT section 13).
  const [picking, setPicking] = useState(null);
  const [focusRowId, setFocusRowId] = useState(null);
  const { draftRestoreDone } = useKeptDraft({
    writer,
    versionId: record.versionId,
    recipeId: record.payload.recipeId,
    batchId: undefined,
    version: null,
    batches: [],
    catalog: null,
    loadFailed: false,
    mode: 'creating',
    amendingBatchId: null,
    penDraft: null,
    draft: null,
    amendBaseline: null,
    amendOpener: null,
    penOpenedAtRef,
    onRestorePlan: doNothing,
    onRestoreRecord: doNothing,
    creating: true,
    creationKind,
    cleanPayload,
    base,
    createDraft,
    onRestoreCreate: (payload) => setCreateDraft(opened(payload)),
    // Right after Start the draft is kept but the maker knows it: say nothing.
    onPageStatus: (message, options) => {
      if (justStarted && message === DRAFT_KEPT_STATUS) return;
      // A press on the version's page that met this kept edit is named (OD_Other).
      announce(asked && message === DRAFT_KEPT_STATUS ? keptDraftStatus(record, asked) : message, options);
    },
    navigate,
  });

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() => repository.listLibrary())
      .then(
        (records) => {
          if (!cancelled) setLibrary(records);
        },
        () => {
          if (!cancelled) setLibraryFailed(true);
        },
      );
    return () => {
      cancelled = true;
    };
  }, []);

  const libraryById = useMemo(() => new Map((library ?? []).map((record) => [record.id, record])), [library]);
  // The Sheet reads the creation as a version (no baseline: nothing to compare
  // with), rebuilt only when the draft or the library changes.
  const version = useMemo(() => creationSheetVersion(createDraft, libraryById), [createDraft, libraryById]);
  const view = useMemo(
    () =>
      sheetView({
        version,
        baseline: null,
        mode: 'creating',
        penDraft: null,
        parentVersion: null,
        showingChanges: false,
        batches: [],
        batchId: undefined,
      }),
    [version],
  );

  // The tab title leads with the recipe name, or Untitled while it is blank
  // (D-08c), the way RecipePage's does.
  const title = creationTitle(createDraft.name);
  useEffect(() => {
    document.title = `${title} · Sprinkles`;
    return () => {
      document.title = 'Sprinkles';
    };
  }, [title]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const request = focusRequestRef.current;
    const page = pageRef.current;
    if (!request || !page) return;
    focusRequestRef.current = null;
    let target;
    if (request === 'save') {
      target = saveButtonRef.current;
    } else if (typeof request === 'object' && request.kind === 'refusal') {
      target = findRefusedField(page, request.target, createDraft, saveButtonRef.current);
    } else if (typeof request === 'object' && request.kind === 'lead-in') {
      target = page.querySelector(`textarea[aria-label="Step ${request.position}, lead-in"]`);
    } else if (typeof request === 'object' && request.kind === 'step-act') {
      // After a move: the same Move button of the moved step, or its other Move
      // button when that one is now off (D-16). Found after the render that
      // reordered the steps, never trusted to a DOM node a keyed reorder moved.
      const step = page.querySelector(`li.mk-step[data-step="${request.n}"]`);
      target = moveFocusTarget(step?.querySelector(':scope > .method-step__body > .method-step__acts') ?? null, request.act);
    } else if (typeof request === 'object' && request.kind === 'step-field') {
      target = page.querySelector(`li.mk-step[data-step="${request.n}"] [data-field="${request.field}"]`);
    } else if (typeof request === 'object' && request.kind === 'add-step-head') {
      target = page.querySelector('.method-region .mk-head-act');
    } else if (typeof request === 'object' && request.kind === 'picker-opener') {
      // The picker closed unpicked: back to the row's Add ingredient that opened
      // it; its Add to step chooser's Cancel when the chooser has replaced the
      // acts; the heading's Add ingredient when the row is gone (review item 10).
      const line = page.querySelector(`tr[data-line="${CSS.escape(request.line)}"]`);
      target =
        line?.querySelector('[data-act="add-ingredient"]') ??
        line?.querySelector('[data-act="cancel"]') ??
        page.querySelector('.ingredient-table-region .mk-head-act');
    } else if (typeof request === 'object' && request.kind === 'row-grams') {
      // The picker a key opened closed unpicked: back to that row's grams; the
      // heading's Add ingredient when the row is gone.
      target =
        page.querySelector(`tr[data-line="${CSS.escape(request.line)}"] textarea`) ??
        page.querySelector('.ingredient-table-region .mk-head-act');
    } else if (typeof request === 'object' && request.kind === 'row-act') {
      // A row's act, found by its line (`${rowId}:${group}`). After a move the
      // other Move button stands in when the pressed one is now off (D-16).
      const line = page.querySelector(`tr[data-line="${CSS.escape(request.line)}"]`);
      target = line?.querySelector(`[data-act="${request.act}"]`);
      if (target?.getAttribute('aria-disabled') === 'true') {
        const other = request.act === 'move-up' ? 'move-down' : 'move-up';
        target = line.querySelector(`[data-act="${other}"]`);
      }
    } else if (typeof request === 'object') {
      // A target added or removed: the step's targets line holds its chips, then
      // its own Add target (the line's first direct control).
      const line = page.querySelector(`li.mk-step[data-step="${request.n}"] > .method-step__body > .method-step__targets`);
      const chips = line ? [...line.querySelectorAll(':scope > .target-chip')] : [];
      const chip = request.kind === 'target-label' ? chips[request.index] : (chips[request.index] ?? chips[request.index - 1]);
      target = chip ? chip.querySelector('.target-chip__label-field') : line?.querySelector(':scope > .text-control');
    } else if (request === 'new-note') {
      target = page.querySelector(`textarea[aria-label="beforeYouStart note ${createDraft.beforeYouStart.length}"]`);
    } else if (request === 'add-note') {
      target = page.querySelector('.before-region .mk-head-act');
    } else if (request === 'picker-place') {
      // The picker takes no focus by itself: the page puts focus in Name when it opens or
      // moves the picker, and scrolls only as far as the picker needs.
      target = page.querySelector('.ingredient-table-region .pick .ing__filters textarea');
      target?.focus({ preventScroll: true });
      if (target) scrollPickerIntoView(target);
      return;
    } else {
      // The table region's add control: Add ingredient, or, while the picker is
      // open in its place, the picker's Cancel.
      target =
        page.querySelector('.ingredient-table-region .mk-head-act') ??
        page.querySelector('.ingredient-table-region .pick__head button');
    }
    target?.focus();
  });

  // The one place a draft change enters: every handler, CreationSetup's onChange
  // and the restore go through it, and while a save is out it does nothing.
  function setCreateDraft(update) {
    if (savingRef.current) return;
    setCreateDraftState(update);
  }

  // Nothing is drawn until the kept-draft hook's own restore read has settled,
  // so nothing can be typed into a read still out and no keystroke is lost to a
  // page left before it resolves. The read is one IndexedDB get.
  const drawn = draftRestoreDone && (library !== null || libraryFailed);

  // Another window has the place (17.1). The editor goes where its Cancel leads with its draft as the store has it, and
  // nothing typed from here on is taken. Answers what was left; null, or the claim's end alone, when the page is leaving
  // by a Save or a Cancel that has ended.
  function putAway() {
    const out = outRef.current;
    if (savingRef.current && out === null) {
      const done = placeForm.end();
      return done ? { done } : null;
    }
    // With a Save or a Cancel still out (the place taken with no question) nobody knows yet how it ends.
    const untyped = !drawn || out !== null || sameCreateDraft(createDraft, cleanPayload ?? opened(blankCreateDraft({ recipeId: record.payload.recipeId, versionId: record.versionId, name: record.payload.name })));
    savingRef.current = true;
    putAwayRef.current = true;
    writer.putAwayDraft();
    return { kind: untyped ? 'empty' : 'draft', at: placeForm.at, again: placeForm.again, done: placeForm.leave(out) };
  }

  // Set before a key can reach the page, from the newest render.
  useLayoutEffect(() => {
    if (placeForm) placeForm.page = { saving: () => outRef.current, untouched: writer.untouched, putAway };
  });

  // Runs a Save or a Cancel and holds its promise while it is out. Each takes the lock itself, before its first wait.
  function start(act) {
    if (savingRef.current) return;
    const out = act().finally(() => {
      if (outRef.current === out) outRef.current = null;
    });
    outRef.current = out;
  }

  if (!drawn) return <PageNotice message={notice} />;

  // A functional update: two edits in one React batch both land, and the
  // payload is never rebuilt during render (useKeptDraft's identity rule).
  function setField(field, value) {
    setCreateDraft((prev) => ({ ...prev, [field]: value }));
  }

  // Before you start (MAKE-08). The Sheet's NoteList calls a change as
  // (listKey, index, text) and a remove as (listKey, index); every change is a
  // functional update over the previous draft.
  const handleChangeNote = (_listKey, index, text) => {
    setCreateDraft((prev) => updateNote(prev, index, text));
  };

  const handleRemoveNote = (_listKey, index) => {
    setCreateDraft((prev) => removeNote(prev, index));
    focusRequestRef.current = 'add-note';
  };

  const handleAddNote = () => {
    setCreateDraft((prev) => addNote(prev));
    focusRequestRef.current = 'new-note';
  };

  // Ingredient rows (MAKE-06). A pick mints the row id here, never in render;
  // every change is a functional update, and the draft keeps the link and the
  // typed grams only (D-07).
  // A pick from a row's Add ingredient lands right after that row, in its group
  // (D-09); the heading's, or an anchor that left its group while the picker was
  // open, adds at the end in no step. The update checks the anchor over its own
  // previous draft, so a change batched with the pick can only make it fall back.
  const handlePick = (record) => {
    const rowId = freshId();
    const anchor = picking;
    setCreateDraft((prev) =>
      anchor && anchorHolds(prev, anchor.afterRowId, anchor.group)
        ? addRowAfter(prev, { rowId, libraryId: record.id, afterRowId: anchor.afterRowId, group: anchor.group })
        : addRow(prev, { rowId, libraryId: record.id }),
    );
    setPicking(null);
    setFocusRowId(rowId);
  };

  // A row's Add ingredient opens the picker anchored to that row; with the picker
  // already open it moves the landing place and focus goes to Name (CONTRACT
  // section 11, 9b).
  // The opener is 'row' (the row's Add ingredient button) or 'grams' (Cmd+Return or
  // Ctrl+Return in the row's grams, section 11, 9c): the same landing, and Cancel
  // goes back to whichever one it was.
  // The picker moves to stand after that row and keeps what was typed in it.
  const handleAddRowAfter = (rowId, group, { opener = 'row' } = {}) => {
    focusRequestRef.current = 'picker-place';
    setPicking((prev) => ({ afterRowId: rowId, group, opener, filters: prev?.filters ?? NO_FILTERS }));
  };

  // The heading's Add ingredient opens the picker at the end of the table.
  const handleAddIngredientAtEnd = () => {
    focusRequestRef.current = 'picker-place';
    setPicking({ afterRowId: null, group: null, opener: 'heading', filters: NO_FILTERS });
  };

  const handleChangeFilters = (filters) => {
    setPicking((prev) => (prev ? { ...prev, filters } : prev));
  };

  // Cancel returns focus to what opened the picker (CONTRACT section 11, 9a): the
  // row's Add ingredient, the row's grams when the key opened it, or the heading's.
  // The row's line is read when Cancel is pressed, so a row that moved into or out
  // of a step while the picker was open is found where it stands.
  const handleCancelPicker = () => {
    const opener = picking;
    setPicking(null);
    if (opener?.opener === 'row') {
      focusRequestRef.current = { kind: 'picker-opener', line: openerLine(createDraft, opener.afterRowId, opener.group) };
    } else if (opener?.opener === 'grams') {
      focusRequestRef.current = { kind: 'row-grams', line: openerLine(createDraft, opener.afterRowId, opener.group) };
    } else focusRequestRef.current = 'ingredient-target';
  };

  const rowName = (rowId) => version.rows.find((row) => row.id === rowId)?.ingredientName ?? '';

  // Remove deletes the row outright (decision 5, STRUCT-01, D-15), whole, from
  // every step it is in: its control goes with it, so a row is never removed
  // twice. Focus goes, after the render, to the next row's remove in the group
  // the press was in, else the previous row's, else the table region's add
  // control: Add ingredient, or the picker's Cancel while the picker is open in
  // its place.
  const handleRemoveRow = (rowId, group = UNPLACED_STEP) => {
    const name = rowName(rowId);
    const ids = groupRows(createDraft, group);
    const at = ids.indexOf(rowId);
    const neighbour = at === -1 ? undefined : (ids[at + 1] ?? ids[at - 1]);
    setCreateDraft((prev) => removeRow(prev, rowId));
    setFocusRowId((prev) => (prev === rowId ? null : prev));
    focusRequestRef.current = neighbour ? { kind: 'row-act', line: `${neighbour}:${group}`, act: 'remove' } : 'ingredient-target';
    announceStructure(`${name} removed`);
  };

  // Move a row within its own group only (STRUCT-02, D-16): one step's rows, or
  // the rows under Not in a step yet. Another step's order is as it was. Focus
  // stays on the same Move button of the row (the other one when it turned
  // off), and the word says where the row went.
  // A keyed move (Ctrl+Cmd+Up or Down in the row's grams, STRUCT-05) asks for no
  // focus: the grams field keeps it, and React DOM's own restore after the commit
  // keeps its caret, so nothing here may set a second one.
  const handleMoveRow = (rowId, group, direction, { keyed = false } = {}) => {
    const ids = groupRows(createDraft, group);
    const at = ids.indexOf(rowId);
    const to = at + (direction === 'up' ? -1 : 1);
    if (at === -1 || to < 0 || to >= ids.length) return;
    const position = `row ${to + 1} of ${ids.length}`;
    let where = '';
    if (group !== UNPLACED_STEP) where = ` in step ${displayNumbers(createDraft.method).get(group)}`;
    else if (liveSteps(createDraft).length > 0) where = ', not in a step yet';
    setCreateDraft((prev) => moveRow(prev, rowId, group, direction));
    if (!keyed) {
      focusRequestRef.current = { kind: 'row-act', line: `${rowId}:${group}`, act: direction === 'up' ? 'move-up' : 'move-down' };
    }
    announceStructure(`${rowName(rowId)}, ${position}${where}`);
  };

  // Add to step (decision 014 1, D-17): the row joins the end of that step's
  // uses, so it reads as that step's last row, and focus goes to its remove.
  const handlePlaceRow = (rowId, n) => {
    const number = displayNumbers(createDraft.method).get(n);
    setCreateDraft((prev) => placeRow(prev, rowId, n));
    focusRequestRef.current = { kind: 'row-act', line: `${rowId}:${n}`, act: 'remove' };
    announceStructure(`${rowName(rowId)} added to step ${number}`);
  };

  // One grams field per line of a row (MAKE-07): a line is named by its row and
  // the step it sits in, UNPLACED_STEP for a row no step uses.
  const handleChangeGrams = (rowId, step, value) => {
    setCreateDraft((prev) => setLineGrams(prev, rowId, step, value));
  };

  const handleBlurGrams = (rowId) => {
    setFocusRowId((prev) => (prev === rowId ? null : prev));
  };

  // Instructions (MAKE-07). Add step on the heading adds a step at the
  // beginning; a step added after step afterN goes one place past it. Focus goes
  // to the new step's lead-in, found by the display number it will carry.
  const handleAddStep = (afterN = null) => {
    const position = afterN === null ? 1 : (displayNumbers(createDraft.method).get(afterN) ?? 0) + 1;
    setCreateDraft((prev) => addStep(prev, { afterN }));
    focusRequestRef.current = { kind: 'lead-in', position };
  };

  // Move a step (STRUCT-02): the stored keys stay as they are and the numbers on
  // screen follow the order. Focus stays on the same Move button of the moved
  // step (D-16). An off button never gets here; the guard is for a stale press.
  // A keyed move (Ctrl+Cmd+Up or Down in a step's field) asks for no focus.
  const handleMoveStep = (n, direction, { keyed = false } = {}) => {
    const word = stepMoveWord(createDraft, n, direction);
    if (word === null) return;
    setCreateDraft((prev) => moveStep(prev, n, direction));
    if (!keyed) focusRequestRef.current = { kind: 'step-act', n, act: direction === 'up' ? 'move-up' : 'move-down' };
    announceStructure(word);
  };

  // Remove a step outright, no strike and no restore (STRUCT-01, D-14): its rows
  // go back under Not in a step yet, and a split row folds its grams into the
  // line left. Focus goes to the next step's lead-in, else the previous one's,
  // else the heading's Add step.
  const handleRemoveStep = (n) => {
    const live = liveSteps(createDraft);
    const at = live.findIndex((step) => step.n === n);
    if (at === -1) return;
    const neighbour = live[at + 1] ?? live[at - 1];
    const leadIn = live[at].leadIn.trim();
    setCreateDraft((prev) => removeStep(prev, n));
    focusRequestRef.current = neighbour ? { kind: 'step-field', n: neighbour.n, field: 'lead-in' } : { kind: 'add-step-head' };
    announceStructure(leadIn === '' ? `Step ${at + 1} removed` : `Step ${at + 1}, ${leadIn}, removed`);
  };

  const handleChangeStepField = (n, field, value) => {
    setCreateDraft((prev) => setStepField(prev, n, field, value));
  };

  // Targets (D-22). Add target puts focus in the new target's label field; a
  // remove puts it, after the render, in the next target's label field, else the
  // previous one's, else the step's Add target.
  const handleAddTarget = (n) => {
    const index = (createDraft.method.find((step) => step.n === n)?.targets ?? []).length;
    setCreateDraft((prev) => addTarget(prev, n));
    focusRequestRef.current = { kind: 'target-label', n, index };
  };

  const handleChangeTarget = (n, index, side, value) => {
    setCreateDraft((prev) => setTarget(prev, n, index, side, value));
  };

  const handleRemoveTarget = (n, index) => {
    setCreateDraft((prev) => removeTarget(prev, n, index));
    focusRequestRef.current = { kind: 'target-after-remove', n, index };
  };

  // The Uses checklist (MAKE-07): ticking a row makes the step use it, and the
  // draft keeps the row's grams lines as the domain op moves them.
  const handleToggleUses = (n, rowId) => {
    setCreateDraft((prev) => toggleStepUses(prev, n, rowId));
  };

  const gramsByLine = new Map(
    createDraft.rows.flatMap((row) => rowLines(createDraft, row.id).map((line) => [`${row.id}:${line.step}`, line.grams])),
  );
  const addedIds = new Set(createDraft.rows.map((row) => row.libraryId));
  const focusLine =
    focusRowId && createDraft.rows.some((row) => row.id === focusRowId)
      ? `${focusRowId}:${rowLines(createDraft, focusRowId)[0].step}`
      : null;

  // Cancel ends the creation for good, and only once the delete has succeeded
  // (RESEARCH Pitfall 6): the Notebook must not read 'discarded' over a draft
  // still kept. While the delete is out the hook holds every write; when it
  // fails the hook gives persistence back and the page stays where it is and
  // says so, so a failed Cancel loses nothing. There is no dialog and no Undo
  // (D-03). It holds the save
  // lock while the delete is out, so a Save pressed then does nothing, and a
  // failed delete releases it so Save and Cancel work again. The delete takes this
  // window's own record only (17.1), so with another window's words still kept it
  // deletes nothing, and the Notebook is told of no discard.
  async function handleCancel() {
    savingRef.current = true;
    let deleted;
    try {
      deleted = await writer.discardDraft({ final: true });
    } catch {
      if (putAwayRef.current) return;
      savingRef.current = false;
      announce(PAGE_LOAD_ERROR);
      return;
    }
    if (putAwayRef.current) return;
    // An edit ends on the version's own page, with no state (D-01).
    if (editing) {
      navigate(notebookPath(stored.recipe.id, stored.version.id), { replace: true });
      return;
    }
    // Nothing deleted is also the answer when no draft was left; a store that cannot be read says neither.
    const discarded =
      deleted || (await repository.getDraft(record.versionId).then((kept) => kept === undefined, () => false));
    if (putAwayRef.current) return;
    navigate(NOTEBOOK_PLACE_PATH, { replace: true, state: discarded ? { discarded: true } : null });
  }

  const refusals = saveAttempts > 0 ? creationSaveBlock(createDraft, { libraryById }) : [];
  const nameRefusal = refusals.find((block) => block.id === 'recipe-name')?.message ?? null;
  const versionRefusal = refusals.find((block) => block.id === 'version-name')?.message ?? null;
  // Every refusal by its block id, for the step fields and the setup cards, and
  // every line-targeted one by its line's key, for the table (D-08, D-11). Both
  // are null before the first refused press and are recomputed from the draft,
  // so each message clears as its field is fixed.
  const saveMessages = saveAttempts > 0 ? new Map(refusals.map((block) => [block.id, block.message])) : null;
  const lineMessages = saveAttempts > 0 ? lineSaveMessages(refusals) : null;
  const noRowsMessage = saveMessages?.get('no-rows') ?? null;

  // Where the picker stands: after the line its opener names while that row is still
  // in its group, which is the rule handlePick lands the pick by, so the picker stands
  // where the pick will land. Otherwise it stands at the end of the table.
  const pickerLine =
    picking && anchorHolds(createDraft, picking.afterRowId, picking.group) ? `${picking.afterRowId}:${picking.group}` : null;
  // Its accessible name says the place, to a screen reader only (CONTRACT section 13).
  // With no row at all it keeps the built name.
  let pickerLabel = 'Add ingredient';
  if (pickerLine) {
    pickerLabel = `Add ingredient after ${rowName(picking.afterRowId)}`;
    if (picking.group !== UNPLACED_STEP) pickerLabel += `, in step ${displayNumbers(createDraft.method).get(picking.group)}`;
    else if (liveSteps(createDraft).length > 0) pickerLabel += ', not in a step yet';
  } else if (createDraft.rows.length > 0) {
    pickerLabel = 'Add ingredient at the end';
    if (liveSteps(createDraft).length > 0) pickerLabel += ', not in a step yet';
  }
  const pickerElement = picking ? (
    <IngredientPicker
      records={library}
      addedIds={addedIds}
      onPick={handlePick}
      onCancel={handleCancelPicker}
      describedBy={noRowsMessage ? NO_ROWS_ERROR_ID : undefined}
      label={pickerLabel}
      filters={picking.filters}
      onChangeFilters={handleChangeFilters}
    />
  ) : null;
  const formRefusal = refusals.find((block) => block.target.kind === 'form')?.message ?? null;
  const underSave = saveFailed ? (editing ? EDIT_SAVE_ERROR : RECIPE_CREATE_ERROR) : (editRefusalLine(editRefusal) ?? formRefusal);

  // Save (MAKE-10): the creation becomes a recipe and its first version in one
  // transaction. The lock is taken before the first await. The draft writer is
  // ended before the transaction so no pending write can put the create draft
  // back after the transaction deletes it (RESEARCH G-10). Success leaves for
  // the new recipe's page only while this page is still mounted; any failure
  // writes nothing, gives the writer back and says so under Save, with the
  // draft as it was. A creation that fails because its version is already
  // stored was saved in another tab. It ends here: its draft is discarded and
  // the page goes to the recipe, with no landing word because this press wrote
  // nothing. The stored version decides this, not the error's text (WR-01).
  async function handleSave() {
    setSaveFailed(false);
    // Any refusal that stands writes nothing: the messages show, and focus goes
    // to the first refused field in page order (D-11).
    const stands = creationSaveBlock(createDraft, { libraryById });
    if (stands.length > 0) {
      focusRequestRef.current = { kind: 'refusal', target: stands[0].target };
      setSaveAttempts((count) => count + 1);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setEditRefusal(null);
    let ended = false;
    try {
      if (editing) {
        // Save-over (STRUCT-04, D-03): the edit's content laid over the stored
        // version, written in one transaction that re-checks, inside itself,
        // that the version still may be edited and is still what this page read.
        // The recipe is read again just before it: one renamed in another window
        // since keeps its new words in a field the maker did not touch.
        // The save starts in a deferred call so endDraft, which is handed the
        // save's own promise, still runs ahead of it: a flush during the save
        // waits for it (15-13, T-15-43).
        const savePromise = Promise.resolve().then(async () => {
          const expected = { version: stored.version, recipe: (await repository.getRecipe(stored.recipe.id)) ?? stored.recipe };
          const draft = withNewestWords(createDraft, cleanPayload, draftFromVersion(expected.version, expected.recipe, catalog.styles));
          const records = applyEditToVersion({ ...expected, draft, libraryById, styles: catalog.styles });
          // Only the record this page left there goes with the Save: another window's words stay.
          await writer.inflightRef.current;
          return repository.saveFirstVersionOver({ ...records, expected, draft: writer.storedRef.current });
        });
        writer.endDraft(savePromise);
        ended = true;
        const result = await savePromise;
        if (!result.saved) {
          // Nothing was written and the draft is kept (D-06): give the writer
          // back and say why under Save. Cancel discards it.
          writer.resumeDraft();
          savingRef.current = false;
          if (mountedRef.current) {
            setSaving(false);
            setEditRefusal(result.reason);
            focusRequestRef.current = 'save';
          }
          return;
        }
        if (mountedRef.current) {
          navigate(notebookPath(stored.recipe.id, stored.version.id), { replace: true, state: { focusVersion: true, saved: 'edited' } });
        }
        return;
      }
      const { recipe, version } = buildCreation(createDraft, {
        libraryById,
        styles: catalog.styles,
        now: new Date().toISOString(),
      });
      const savePromise = Promise.resolve().then(() => repository.createRecipeWithVersion({ recipe, version }));
      writer.endDraft(savePromise);
      ended = true;
      await savePromise;
      if (mountedRef.current) {
        navigate(notebookPath(recipe.id, version.id), { replace: true, state: { focusVersion: true, saved: 'created' } });
      }
    } catch {
      if (putAwayRef.current) return;
      const savedElsewhere = editing
        ? undefined
        : await Promise.resolve()
            .then(() => repository.getVersion(record.versionId))
            .catch(() => undefined);
      if (putAwayRef.current) return;
      if (savedElsewhere) {
        await writer.discardDraft({ final: true }).catch(() => {});
        if (mountedRef.current) {
          navigate(notebookPath(savedElsewhere.recipeId, savedElsewhere.id), { replace: true, state: { focusVersion: true } });
        }
        return;
      }
      if (ended) writer.resumeDraft();
      savingRef.current = false;
      if (mountedRef.current) {
        setSaving(false);
        setSaveFailed(true);
        focusRequestRef.current = 'save';
      }
    }
  }

  return (
    <>
      <PageNotice message={notice} />
      <div className="notebook mk-page" ref={pageRef}>
        <p className="visually-hidden" role="status" aria-live="polite">
          {structureWord}
        </p>
        <header className="notebook-band">
          <div className="notebook-band__grid">
            <section className="notebook-recipe" aria-label="Recipe">
              <div className="notebook-recipe__form">
                <label className="notebook-field">
                  <span className="notebook-caption">Recipe name</span>
                  <textarea
                    rows="1"
                    className="ink-field"
                    disabled={saving}
                    value={createDraft.name}
                    aria-label="Recipe name"
                    aria-invalid={nameRefusal ? 'true' : undefined}
                    aria-describedby={nameRefusal ? 'creation-name-error' : undefined}
                    onChange={(event) => setField('name', stripNewlines(event.target.value))}
                    onKeyDown={holdReturn}
                  />
                  <FieldFeedback error={nameRefusal} errorId="creation-name-error" />
                </label>
                <label className="notebook-field">
                  <span className="notebook-caption">Recipe description</span>
                  <textarea
                    className="prose-field"
                    rows="3"
                    disabled={saving}
                    value={createDraft.description}
                    aria-label="Recipe description"
                    onChange={(event) => setField('description', event.target.value)}
                  />
                </label>
              </div>
            </section>
            <form
              className="notebook-ceremony"
              aria-label={editing ? 'Edit version' : 'New recipe'}
              onSubmit={(event) => event.preventDefault()}
            >
              <span className="notebook-caption">{editing ? 'Version 1 · editing' : 'New recipe · draft'}</span>
              <label className="notebook-field">
                <span className="notebook-caption">Version name</span>
                <textarea
                  rows="1"
                  className="ink-field"
                  required
                  disabled={saving}
                  value={createDraft.versionLabel}
                  aria-label="Version name"
                  aria-invalid={versionRefusal ? 'true' : undefined}
                  aria-describedby={versionRefusal ? 'creation-version-error' : undefined}
                  onChange={(event) => setField('versionLabel', stripNewlines(event.target.value))}
                  onKeyDown={holdReturn}
                />
                <FieldFeedback error={versionRefusal} errorId="creation-version-error" required />
              </label>
              <div className="notebook-ceremony__actions">
                <Button className="notebook-action--outline" disabled={saving} onClick={() => start(handleCancel)}>
                  Cancel
                </Button>
                <Button ref={saveButtonRef} className="notebook-action" disabled={saving} onClick={() => start(handleSave)}>
                  {saving ? 'Saving…' : 'Save'}
                </Button>
              </div>
              {underSave && (
                <p className="field-error" role="status">
                  {underSave}
                </p>
              )}
            </form>
          </div>
        </header>
        {libraryFailed ? (
          <div className="not-found">
            <p>{PAGE_LOAD_ERROR}</p>
          </div>
        ) : (
          <div className="notebook-body">
            <div className="notebook-body__sheet">
              <RecipeSheet
                view={view}
                version={version}
                mode="creating"
                penDraft={null}
                creationRows={{
                  gramsByLine,
                  // The row just added from the picker holds focus in its grams: the line is
                  // read from where it stands on the committed draft, so a pick that landed
                  // in a step and one that fell back to no step both find it.
                  focusLine,
                  lineMessages,
                  onChangeGrams: handleChangeGrams,
                  onBlurGrams: handleBlurGrams,
                  onRemoveRow: handleRemoveRow,
                  onMoveRow: handleMoveRow,
                  onPlaceRow: handlePlaceRow,
                  onAddRowAfter: handleAddRowAfter,
                  picker: pickerElement && createDraft.rows.length > 0 ? { line: pickerLine, element: pickerElement } : null,
                }}
                onChangePenNoteText={handleChangeNote}
                onRemovePenNote={handleRemoveNote}
                beforeAct={
                  <Button className="text-control mk-head-act" onClick={handleAddNote}>
                    Add note
                  </Button>
                }
                ingredientsMessage={noRowsMessage}
                ingredientsAct={
                  picking ? null : (
                    <Button
                      className="text-control mk-head-act"
                      aria-describedby={noRowsMessage ? NO_ROWS_ERROR_ID : undefined}
                      onClick={handleAddIngredientAtEnd}
                    >
                      Add ingredient
                    </Button>
                  )
                }
                ingredientsFoot={createDraft.rows.length > 0 ? null : pickerElement}
                creationMethod={
                  <CreationSteps
                    draft={createDraft}
                    version={version}
                    saveMessages={saveMessages}
                    onAddStep={handleAddStep}
                    onRemoveStep={handleRemoveStep}
                    onMoveStep={handleMoveStep}
                    onChangeStepField={handleChangeStepField}
                    onAddTarget={handleAddTarget}
                    onChangeTarget={handleChangeTarget}
                    onRemoveTarget={handleRemoveTarget}
                    onToggleUses={handleToggleUses}
                  />
                }
              />
            </div>
            <aside className="notebook-log" aria-label="Setup">
              <CreationSetup createDraft={createDraft} onChange={setCreateDraft} saveMessages={saveMessages} />
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
