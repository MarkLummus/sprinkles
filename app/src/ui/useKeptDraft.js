import { useEffect, useRef, useState } from 'react';
import { repository } from '../store/repository.js';
import { buildDraftRecord, draftFamily, draftMatchesCreate, draftMatchesEdit, isPenDraft } from '../domain/draft.js';
import { keptDraftFits } from '../domain/firstVersion.js';
import { sameRecord } from '../domain/canonical.js';
import { sameCreateDraft } from '../domain/creationSave.js';
import { derivePenState, isPenDraftDirty } from '../domain/penDraft.js';
import { isDraftDirty } from '../domain/recordDraft.js';
import { editPath, notebookPath } from './notebookPaths.js';
import { DRAFT_DISCARDED_STATUS, DRAFT_GONE_STATUS, DRAFT_KEPT_STATUS, DRAFT_NOT_DISCARDED_STATUS, DRAFT_SWAPPED_STATUS, keptDraftStatus, misfitStatus, openElsewhereStatus } from './draftNotice.js';
import { claimDraft } from './openPens.js';
import { editingPlace } from './editingPlace.js';
import { GRANTED } from './placeContext.js';

// The page notice a restored draft announces (D-15; sketch 010 decide-p4-draft-kept-words
// C, screen-draft-kept-words.html). Sent with no options, so the router's
// PageStatus clears it after its own five seconds and nothing persists it.
export { DRAFT_KEPT_STATUS };

// Which sentence a refused Edit gets: with an edit kept there is a draft to open here; with none, or one that cannot be
// read, Edit is named. A look only.
export async function refusedEditAct(versionId) {
  try {
    return (await repository.getDraft(versionId))?.kind === 'edit' ? 'draft' : 'edit';
  } catch {
    return 'edit';
  }
}

// How long after the last change a draft is written.
const DEBOUNCE_MS = 250;

// What the page asks for when it opens itself, with no button pressed.
const PAGE_ASK = { act: 'draft' };

// The kept draft's writer (Phase 8 cut 5, D-08). It owns the three refs the
// draft effects share and the functions that write or end a draft, and it
// declares no effect and knows nothing about pens. That is what lets both pen
// hooks take discardDraft without needing each other to initialise: the shell
// calls this first, then useVersionPen with discardDraft, then useKeptDraft
// with the writer and the version pen's restorePlan.
//
// The writer knows whose draft it keeps: a version's one draft key is shared by
// the pens ('pen', the default), a creation ('create') and an edit ('edit'), and
// every delete it makes names its family. So another tab's batch save, whose
// record pen discards its own draft afterwards, can never delete a kept edit
// draft, and an edit's Cancel can never delete a pen's (T-11-55).
//
// A flush's answer is true only when the store holds the newest record the page
// has handed the writer (or there was nothing to write), and false when a write
// was refused, failed or has no known outcome (plan 15-13, OFFL-02).
export function useDraftWriter(versionId, family = 'pen', kept = null) {
  //  - draftStoredRef: whether a record may be sitting in the store for this
  //    version, so a pen that goes clean deletes it and a pen that was never
  //    dirty writes nothing at all.
  //  - pendingDraftRef / draftTimerRef: the record waiting out the 250 ms
  //    debounce, and its timer.
  const draftStoredRef = useRef(false);
  const pendingDraftRef = useRef(null);
  const draftTimerRef = useRef(null);
  //  - endedRef: set by a final discard (Cancel on a creation) while its
  //    delete is out and left set once the delete has succeeded, so nothing
  //    writes the record back; a failed delete clears it.
  const endedRef = useRef(false);
  //  - heldRef: the record endDraft set aside, so resumeDraft can write it back
  //    if the save that ended the draft fails.
  const heldRef = useRef(null);
  //  - inflightRef: the newest write still out (a promise of true or false that
  //    never rejects), or null. Each write starts after the one before it has
  //    settled, so a flush can wait for the whole chain.
  const inflightRef = useRef(null);
  //  - generationRef: how many times the persist effect has told the writer what
  //    the store should hold. A write that was refused or failed goes back to
  //    waiting only if that count has not moved since it started, so a record
  //    typed or cleared meanwhile is never overwritten by an older one.
  //  - endWaitRef: while the writer is ended, a promise that settles true when
  //    the end succeeded (the save or the final discard's delete) and false when
  //    it failed, so a flush can wait for it; null when the end names no promise.
  const generationRef = useRef(0);
  const endWaitRef = useRef(null);
  //  - putAwayRef: how many times the form was put away for another window
  //    (17.1). A write begun before that never reaches the store after it.
  const putAwayRef = useRef(0);
  //  - storedRef: the record the store holds from this writer: the last one it
  //    read back or wrote, null when it left none. A delete names it, so a
  //    window that lost the place never deletes what another wrote since.
  //    `kept` is the record a page opens on.
  const storedRef = useRef(kept);
  //  - endedAtRef: putAwayRef as endDraft found it, for resumeDraft.
  const endedAtRef = useRef(0);
  //  - dueRef: when the waiting record was to be written; Infinity with none
  //    waiting, or with one that a failed write gave back.
  const dueRef = useRef(Infinity);

  // A write this late means that the window hung, long enough for another to
  // have taken the place without its knowing.
  const isLate = () => pendingDraftRef.current !== null && Date.now() - dueRef.current >= 500;

  // Takes the newest record and the time it is due. A key pressed while the
  // window hung does not make the waiting record any less late.
  function keepWaiting(record) {
    if (!isLate()) dueRef.current = Date.now() + DEBOUNCE_MS;
    pendingDraftRef.current = record;
  }

  // The way a waiting record is written: at once, in the same task, since a page
  // that is going waits for nothing. Only a late write asks the lock list first,
  // so that word of a place taken comes before it.
  function flushInTime() {
    return isLate() ? editingPlace.look().then(() => flushPendingDraft()) : flushPendingDraft();
  }

  // Writes the record waiting out the debounce at once. Reads refs only, so
  // the listener below can hold the first render's copy for the page's life.
  // Returns a promise that never rejects: true once the store holds the newest
  // record (or there was nothing to write), false when the write was refused
  // (saveDraft resolved false) or failed (it rejected). With nothing waiting it
  // answers with the write already out, so a write the debounce or a hidden tab
  // started a moment ago is never reported as done while it is still out. A
  // refused or failed record goes back to waiting, so the next flush retries it
  // with no new typing. An ended writer's flush waits for the end (15-13).
  // `first` is awaited before the record, taken now, is written.
  function flushPendingDraft(first) {
    if (endedRef.current) return waitForEnd();
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
    const record = pendingDraftRef.current;
    if (!record) return inflightRef.current ?? Promise.resolve(true);
    pendingDraftRef.current = null;
    dueRef.current = Infinity;
    draftStoredRef.current = true;
    const generation = generationRef.current;
    const opened = putAwayRef.current;
    const before = inflightRef.current ?? Promise.resolve();
    const write = (first ? before.then(first) : before)
      .then(() => {
        if (putAwayRef.current !== opened) return true;
        return editingPlace.placeGone() ? false : repository.saveDraft(record);
      })
      .then(
        (stored) => stored !== false,
        () => false,
      )
      .then((written) => {
        if (written && putAwayRef.current === opened) storedRef.current = record;
        if (!written && generationRef.current === generation && putAwayRef.current === opened) {
          if (endedRef.current) heldRef.current = heldRef.current ?? record;
          else pendingDraftRef.current = pendingDraftRef.current ?? record;
        }
        return written;
      });
    inflightRef.current = write;
    write.then(() => {
      if (inflightRef.current === write) inflightRef.current = null;
    });
    return write;
  }

  // The flush of an ended writer: wait for the end to settle. If the writer is
  // still ended the save or the delete succeeded and owns the record (true); a
  // failed end, or one that names no promise, is never read as written (false).
  // If the page gave the writer back meanwhile (resumeDraft, or the failed
  // delete's write-back) the answer is the result of the write that followed.
  function waitForEnd() {
    const wait = endWaitRef.current;
    if (!wait) return Promise.resolve(false);
    return wait.then((succeeded) => (endedRef.current ? succeeded : flushPendingDraft()));
  }

  // Deletes this writer's own record and no other, once the write that is out
  // has settled. With none of its own there is nothing to delete.
  async function deleteOwn() {
    await inflightRef.current;
    const mine = storedRef.current;
    if (mine === null) return false;
    const deleted = await repository.deleteDraft(versionId, family, mine);
    if (storedRef.current === mine) storedRef.current = null;
    return deleted;
  }

  // Whether the store is as this writer left it.
  async function untouched() {
    await inflightRef.current;
    return sameRecord((await repository.getDraft(versionId)) ?? null, storedRef.current);
  }

  // Save and Cancel end a draft: drop whatever is waiting to be written, so a
  // keystroke typed just before Save cannot write the draft back after it
  // was deleted, then delete the stored record. Returns the delete's promise.
  //
  // A final discard (Cancel on a creation) also holds every write while its
  // delete is out: the restore, the persist effect and the flushes write
  // nothing, so no late read or edit can put the record back. It ends the kept
  // draft for good only once the delete has succeeded. When the delete fails
  // the record is still in the store, so persistence comes back: the ink that
  // was waiting at Cancel, or the newest record held since, is written at
  // once, and later edits are debounced as before. A plain discard (the pens')
  // never touches endedRef. The returned promise carries the delete's own
  // rejection to a caller that awaits it; the handled branch keeps a caller
  // that does not await it from raising an unhandled rejection.
  function discardDraft({ final = false } = {}) {
    const held = pendingDraftRef.current;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
    pendingDraftRef.current = null;
    draftStoredRef.current = false;
    if (final) endedRef.current = true;
    const opened = putAwayRef.current;
    const deleted = deleteOwn();
    if (final) {
      endWaitRef.current = deleted.then(
        () => true,
        () => false,
      );
      deleted.then(
        () => {
          pendingDraftRef.current = null;
        },
        () => {
          if (putAwayRef.current !== opened) return;
          endedRef.current = false;
          draftStoredRef.current = true;
          pendingDraftRef.current = pendingDraftRef.current ?? held;
          flushPendingDraft();
        },
      );
    }
    deleted.catch(() => {});
    return deleted;
  }

  // Save ends a creation's draft without deleting it (Phase 11, MAKE-10): the
  // save transaction deletes the record itself, in the same transaction that
  // writes the recipe and its version, so a failed save leaves the draft where
  // it was. Until then nothing may write the record back, or a pending write
  // would put it in the store after the transaction deleted it (RESEARCH
  // G-10): the timer is cleared, the waiting record is held aside, and endedRef
  // makes the persist effect and the unmount flush write nothing. `until` is the
  // save's own promise: a flush while ended waits for it (true when the save
  // succeeded and owns the record, false when it failed), and a flush during a
  // refused save waits for the write-back resumeDraft starts. Without it the end
  // is of unknown outcome, so a flush answers false.
  function endDraft(until) {
    endWaitRef.current = until
      ? Promise.resolve(until).then(
          () => true,
          () => false,
        )
      : null;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
    heldRef.current = pendingDraftRef.current ?? heldRef.current;
    pendingDraftRef.current = null;
    endedRef.current = true;
    endedAtRef.current = putAwayRef.current;
  }

  // A save that failed gives the writer back: the newest record held since
  // endDraft (the persist effect keeps filling pendingDraftRef while ended), or
  // the one set aside, is written at once, and later edits are debounced as before.
  // Put away meanwhile, its words are the other window's to change: nothing is written back.
  function resumeDraft() {
    if (putAwayRef.current !== endedAtRef.current) return;
    endedRef.current = false;
    draftStoredRef.current = true;
    pendingDraftRef.current = pendingDraftRef.current ?? heldRef.current;
    heldRef.current = null;
    endWaitRef.current = null;
    flushPendingDraft();
  }

  // A pen's Save removes the draft it is given, so the record is taken at the press: later words are never in it.
  // Its write waits for the lock list, so that a window that hung hears it has lost the place and writes over nobody.
  function endWith(save) {
    return flushPendingDraft(editingPlace.look).then(() => save(storedRef.current));
  }

  // Another window has the place (17.1): the form closes and its draft stays. Nothing waiting is written and nothing is
  // deleted, by a timer, a flush, an unmount or the persist effect. Answers whether the form had words of its own.
  function putAwayDraft() {
    const words = draftStoredRef.current || pendingDraftRef.current !== null;
    putAwayRef.current += 1;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = null;
    pendingDraftRef.current = null;
    heldRef.current = null;
    draftStoredRef.current = false;
    return words;
  }

  return { draftStoredRef, pendingDraftRef, draftTimerRef, endedRef, inflightRef, generationRef, keepWaiting, flushInTime, discardDraft, endDraft, endWith, resumeDraft, putAwayDraft, storedRef, deleteOwn, untouched };
}

// Every mounted kept-draft writer, and every final flush of a writer that has
// just unmounted until it settles. The Shell's Update cannot reach a page's
// writer any other way (RESEARCH finding 1), and it reloads the page only when
// flushAllKeptDrafts() says every kept draft is in the store (D-05, OFFL-02).
// useKeptDraft registers its writer here from its pagehide effect, never from
// useDraftWriter, which declares no effect.
const keptWriters = new Set();
const unmountWrites = new Set();

// Flushes every mounted writer and every write still settling from one that
// just unmounted, and waits for them all. Typing can land while a round is out,
// so it repeats while any writer's generation moved, a writer came or went, or a
// record is waiting, up to five rounds. It resolves true only when a round ends
// with every write true and nothing moved, and false otherwise. The last check
// and the caller's reload run in one continuation of this promise with no task
// between them, so no keystroke can land after the check.
export async function flushAllKeptDrafts() {
  for (let round = 0; round < 5; round += 1) {
    const writers = [...keptWriters];
    const generations = writers.map((entry) => entry.generation());
    const results = await Promise.allSettled([...writers.map((entry) => entry.flush()), ...unmountWrites]);
    if (!results.every((result) => result.status === 'fulfilled' && result.value === true)) return false;
    const now = [...keptWriters];
    const settled =
      now.length === writers.length &&
      now.every((entry, i) => entry === writers[i] && entry.generation() === generations[i] && !entry.waiting());
    if (settled) return true;
  }
  return false;
}

// Whether a mounted writer, or one that has just unmounted, has words the store does not hold yet (261225-041: an
// Import asks before it opens the file chooser).
export function draftWordsWaiting() {
  return unmountWrites.size > 0 || [...keptWriters].some((entry) => entry.waiting());
}

// The kept-draft effects (Phase 8 cut 6, EDIT-05, D-08, D-10). `catalog` is the
// page's { scales, problems }: the restore checks a kept record draft against
// it (a Correct draft against its batch's own snapshot, a plan draft against
// neither). Called after
// useVersionPen, above the early returns: the writer comes from useDraftWriter,
// onRestorePlan is useVersionPen's restorePlan, and onRestoreRecord is the
// record pen's half of a restore. Both callbacks run only after the restore
// guard has seen the version and its batches, so they are safe while records
// are still loading.
//
// A creation (Phase 9, D-18) goes through the same hook and the same restore
// path. With `creating` true there is no stored version yet, so the restore
// waits for neither a version nor its batches, a stored draft is checked with
// the create kind's own fit check, onRestoreCreate receives its payload, and
// the persist effect keeps `createDraft` as a draft of kind create. Nothing is
// written to versions, recipes or batches. The creation editor must hold
// createDraft as state: a new object on every change and the same object
// across renders when nothing changed, never a payload rebuilt during render.
// The late-read rule below compares object identity, so a rebuilt payload
// would read as typed on every render and skip every restore.
// `base` is an edit page's base keys (editBase), written on every edit record so a
// later open can tell whether the version moved under it (WR-02); null writes none.
// `keepPlanShut` is true below 724 (PHONE-01, CONTRACT section 2): the phone opens
// no pen, so a fitting Next version draft is left where it is, shut and untouched,
// and comes back as `heldPlan`. `planGuard` is the page's one answer to whether a
// plan draft is held: true while one is held, while the re-read after the window
// widens is out, and below 724 until the first restore read has settled. While it is
// true the page draws no record act and no Correct; a press that comes all the same
// meets the held record in openDraft, as every press does.
//
// A plan, record or amend draft that no longer fits its stored version is never deleted (261224-gjd, TR_Draft): it
// comes back as `misfit`, the page shows its words, every opening on the version is refused in words, and
// `discardMisfit` is its one end. A re-read that finds the shown draft fits again (`holdStored`) runs the page's own
// opening. That opening is not the maker's: it waits while the Rename form is open, and the pen it opens takes the
// focus only when the focus was inside the block (`quietOpen` otherwise, which the pens' mount focus reads).
// `arrivedQuiet` carries that across the move to a Correct draft's own batch.
//
// `openDraft(ask)` is the one way a version's pen opens (261223-rsk): the page's own
// arrival calls it with nothing, a button and a route intent with what was pressed
// (draftNotice.js's ask, plus `open`, the pressed pen's own opener). One opening is
// out at a time, and the last button pressed is the one it answers. It claims the
// version's one pen (openPens.js), reads the kept draft and the page's records from
// the store (`readNow`), draws them, and then opens the kept draft, or the pressed
// pen when none is kept: a draft is never judged, and no pen opened, on records
// older than the store's. Another tab holding the claim is said in words and
// nothing is touched. The claim is let go once no pen came of it, or once the pen
// has closed and its last save, write or delete has landed, and with the page.
//
// Before the claim an opening takes the editing place (17.1, `place` from
// usePlace): one window of a browser has a form open. Refused, nothing opens and
// the Shell's notice says why. The place is given back after the claim, always.
// When another window takes it, `putAway` closes what is open here without
// deleting its draft (`onPutAway` closes the page's form), or drops the opening
// that is out, which then asks for nothing more and opens nothing.
// `arrivedState` is the route state the page mounted with: moved to with a
// button's ask, it takes the place before its records are read.
export function useKeptDraft({
  writer,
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
  onRestorePlan,
  onRestoreRecord,
  creating = false,
  creationKind = 'create',
  cleanPayload = null,
  base = null,
  createDraft,
  onRestoreCreate,
  onDiscarded = () => {},
  onBlockGone = () => {},
  isRenaming = () => false,
  renameHolds = () => false,
  blockHasFocus = () => false,
  arrivedQuiet = false,
  onUnread = () => {},
  savingRef = { current: null },
  keepPlanShut = false,
  isPenOpen = () => false,
  readNow = async () => () => true,
  onPageStatus,
  navigate,
  place = GRANTED,
  onPutAway = () => null,
  arrivedState = null,
}) {
  const { draftStoredRef, pendingDraftRef, draftTimerRef, endedRef, inflightRef, generationRef, keepWaiting, flushInTime, storedRef, deleteOwn } = writer;
  // Whose draft this page keeps: the pens' ('pen'), or the creation's own kind.
  const family = creating ? creationKind : 'pen';

  // Kept drafts (04-09, D-14 to D-17). A pen's draft lives in the drafts store,
  // through the repository seam, from its first keystroke until Save or
  // Cancel: a reload, a closed tab, a crash or the next day brings the pen
  // back with its ink. The refs below hold what the effects share; each is
  // read at the moment it fires, so none of them is a dependency.
  //  - draftRestoreStartedRef: the restore runs once per page instance. A ref,
  //    not state, and no cancelled flag: StrictMode runs the effect twice in
  //    development, and a flag set by the first cleanup would drop the read the
  //    guard let through.
  //  - draftRestoreDone: the persist effect below waits for it (research
  //    Pitfall 5): on first render mode is 'reading' and both drafts are null,
  //    which reads as clean and would delete the draft the restore is about to
  //    read.
  //  - draftStoredRef / pendingDraftRef / draftTimerRef: the writer's refs
  //    (useDraftWriter).
  const [draftRestoreDone, setDraftRestoreDone] = useState(false);
  const draftRestoreStartedRef = useRef(false);
  // The plan record the restore left shut below 724, or null; whether the re-read
  // after widening is out; and the round that re-runs the one restore effect. The
  // flag is read when the read resolves, so the width then decides, not the width
  // when it began.
  const [heldPlan, setHeldPlan] = useState(null);
  const [planRestoring, setPlanRestoring] = useState(false);
  const [restoreRound, setRestoreRound] = useState(0);
  const keepPlanShutRef = useRef(keepPlanShut);
  keepPlanShutRef.current = keepPlanShut;
  // The payload a creation's editor holds now, compared with the one it held
  // when the read began (a changed one means the maker typed while it was out).
  const createDraftRef = useRef(createDraft);
  createDraftRef.current = createDraft;

  // The records and the pens' restores as the newest render has them: an opening draws the store's records first.
  const recordsRef = useRef(null);
  const [swapped, setSwapped] = useState(Boolean(arrivedState?.swapped));
  recordsRef.current = { version, recipe, versions, batches, catalog, onRestorePlan, onRestoreRecord, swapped };

  // The opening a re-read started, until it has ended; and whether the pen about to open takes no focus.
  const rereadRef = useRef(false);
  const [quietOpen, setQuietOpen] = useState(false);
  // The kept draft, a pen's or an edit's, that no longer fits, shown on the page to read or discard. Set by an opening or a re-read; only a
  // read of the store that finds none here, or one that fits (opened, held, or waiting for the place), takes it away.
  const [misfit, setShownMisfit] = useState(null);
  const misfitRef = useRef(null);
  const discardingRef = useRef(false);
  function setMisfit(record) {
    // Read again and the same: the object stays, so a Discard waiting on it still finds its own block.
    if (record !== null && misfitRef.current !== null && sameRecord(record, misfitRef.current)) return;
    if (record === null && misfitRef.current !== null && blockHasFocus()) onBlockGone();
    misfitRef.current = record;
    fitsUnseenRef.current = false;
    setShownMisfit(record);
    if (record === null) return;
    if (replacesShown(record)) markSwapped(true);
    lastShownRef.current = record;
  }
  // The record the block last showed, kept while the block is away, and whether the maker has yet to be told of another.
  const lastShownRef = useRef(null);
  const untoldRef = useRef(swapped);
  const replacesShown = (record) => lastShownRef.current !== null && !sameRecord(record, lastShownRef.current);
  function markSwapped(yes) {
    untoldRef.current = yes;
    setSwapped(yes);
  }
  function forgetShown() {
    lastShownRef.current = null;
    markSwapped(false);
  }
  function tellSwapped() {
    untoldRef.current = false;
    onPageStatus(DRAFT_SWAPPED_STATUS);
  }
  // A block taken away by a refused opening because its draft fits: that draft waits to be opened here.
  const fitsUnseenRef = useRef(false);
  // What a refused opening leaves on the page.
  function showKept(record) {
    if (!record || isElsewhere(record, recordsRef.current.batches)) return;
    const ours = familyOf(record) !== null && !isForeign(record);
    const fits = ours && fitsPage(record);
    const unseen = fits && (misfitRef.current !== null || fitsUnseenRef.current);
    setMisfit(ours && !fits ? record : null);
    fitsUnseenRef.current = unseen;
  }
  // The version the open pen's draft was typed on: a restored draft's own (none for one an older build kept), else the
  // version the pen opened on.
  const typedOnRef = useRef(null);
  // The record last restored or last built: one with the same words keeps its time, so "Last typed" says when the words
  // changed (261225-041). What an opening brings in by itself (a rename, a newer tasting) is not typing, so the first
  // record built after a restore keeps the time whatever it says.
  const lastTypedRef = useRef(null);
  const landedRef = useRef(false);

  // The opening that is out, an object of its own (null with none), and the button it answers: the last one pressed,
  // null for the page itself. `lastAskRef` keeps that answer after the opening has ended, for Use it here.
  const askRef = useRef(null);
  const openingRef = useRef(null);
  const lastAskRef = useRef(null);
  // What this page has asked for, each the promise of its answer: the version's claim and the editing place. And the
  // letting go that is under way.
  const claimRef = useRef(null);
  const placeRef = useRef(null);
  const lettingRef = useRef(null);
  const goneRef = useRef(false);

  // Lets go of the claim, also one still being asked for, waits for the claim's own end, and then gives back the place:
  // a window let in sooner would be refused by the claim. Answers the promise of both, the same one while it runs, or
  // null with nothing to let go.
  function letGo() {
    const claiming = claimRef.current;
    const placing = placeRef.current;
    if (!claiming && !placing) return lettingRef.current;
    claimRef.current = null;
    placeRef.current = null;
    // A save still out ends first, and with it the delete of the draft it ends.
    const saving = savingRef.current;
    const done = Promise.resolve(claiming)
      .then((claim) => claim && Promise.resolve(saving).then(flushAllKeptDrafts).then(() => inflightRef.current).then(claim, claim))
      .then(() => placing)
      .then((release) => release?.());
    lettingRef.current = done;
    done.then(() => {
      if (lettingRef.current === done) lettingRef.current = null;
    });
    return done;
  }

  // Answers the opening's promise: it ends when the form that comes of it, here or on the page it moves to, has the
  // place, or when nothing comes of it.
  function openDraft(ask = null) {
    if (ask) {
      askRef.current = ask;
      lastAskRef.current = ask;
      setQuietOpen(false);
    }
    if (openingRef.current) return openingRef.current.ended;
    const opening = {};
    openingRef.current = opening;
    lastAskRef.current = ask;
    opening.ended = findDraft(opening).catch(() => failed(opening));
    return opening.ended;
  }

  // Use it here, for what was refused or put away. A press made since is the one answered, and a form opened since
  // stands.
  function openAgain(ask) {
    if (openingRef.current) return openingRef.current.ended;
    return isPenOpen() ? undefined : openDraft(ask);
  }

  // Whether the opening has been dropped, or its page has gone. What it asked for is in claimRef and placeRef, so
  // whoever ended it has given that back.
  const over = (opening) => openingRef.current !== opening || goneRef.current;

  // A record of another family on this key is someone else's: an edit's that fits on the recipe page, a pen's on the
  // edit page. A kind that names no family is garbage, and nobody's.
  function familyOf(record) {
    try {
      return draftFamily(record.kind);
    } catch {
      return null;
    }
  }
  // An edit that no longer fits is not someone else's on the recipe page: it is read there.
  const isForeign = (record) => ![family, null].includes(familyOf(record)) && (creating || record.kind !== 'edit' || fitsPage(record));
  // The newest render's records and catalog: land() draws all of one read together, before a draft is judged.
  function fitsPage(record) {
    if (!creating) return keptDraftFits(record, recordsRef.current);
    return creationKind === 'edit' ? draftMatchesEdit(record) : draftMatchesCreate(record);
  }

  // A Correct or Record tasting draft whose batch is stored belongs on that batch's own address.
  const isElsewhere = (record, readBatches) =>
    record.kind === 'amend' && batchId !== record.amendingBatchId && readBatches.some((batch) => batch.id === record.amendingBatchId);

  // A fitting Next version draft below 724 is left where it is (keepPlanShut): not opened, said or claimed, and
  // draftStoredRef stays unset, so the persist effect neither writes over it nor deletes it. True when it was that.
  function holdShut(record) {
    if (creating || record.kind !== 'plan' || !keepPlanShutRef.current || !fitsPage(record)) return false;
    setHeldPlan(record);
    setMisfit(null);
    settled();
    return true;
  }

  // Whether a form may come of this opening: something was pressed, or the kept draft would open here by itself. No
  // form opens for one that no longer fits, or belongs on its batch's address.
  function opensForm(record) {
    if (askRef.current !== null) return true;
    if (!record || familyOf(record) === null || isForeign(record) || !fitsPage(record)) return false;
    return !isElsewhere(record, recordsRef.current.batches);
  }

  // The place, before a form opens. True when this window has it and the opening goes on. Refused: a kept draft that no
  // longer fits is shown, and the notice stands when something was pressed, or when the page would have opened a draft
  // by itself and no re-read started this. `instead`: what Use it here asks for when nothing was pressed.
  async function holdPlace(opening, record, instead = null) {
    placeRef.current ??= place.take(form);
    const release = await placeRef.current;
    if (over(opening)) return false;
    if (release) return true;
    placeRef.current = null;
    const kept = record ?? (await repository.getDraft(versionId).catch(() => null));
    if (over(opening)) return false;
    const ask = askRef.current;
    const mine = Boolean(kept) && familyOf(kept) !== null && !isForeign(kept);
    const fits = mine && fitsPage(kept);
    showKept(kept);
    if (ask !== null || (fits && !rereadRef.current)) place.refused(() => openAgain(ask ?? instead), { pressed: ask !== null });
    settled();
    return false;
  }

  async function findDraft(opening) {
    // One turn, so that a route intent asking in the page's first effects is the one answered.
    await undefined;
    if (over(opening)) return;
    const read = () => repository.getDraft(versionId);
    const createDraftAtRead = createDraftRef.current;
    let record;
    let land;
    if (creating || askRef.current === null) record = await read();
    if (over(opening)) return;
    if (creating) land = await readNow();
    else {
      // A page that only arrives claims nothing until there is a draft to open or to show, so it refuses nobody.
      if (askRef.current === null) {
        if (!record || isForeign(record)) {
          setMisfit(null);
          settled();
          return;
        }
        if (holdShut(record)) return;
      }
      if (opensForm(record) && !(await holdPlace(opening, record))) return;
      // Looked again in the same task as the request: a page can go between an answer and the next line.
      if (over(opening)) return;
      claimRef.current = claimDraft(versionId);
      const claim = await claimRef.current;
      if (over(opening)) return;
      if (claim === null) {
        // A draft of another address was not asked a place for. Another window may hold both, with that form open:
        // then the notice says so, and the sentence below is for a window on an older build alone.
        const elsewhere = askRef.current === null && !rereadRef.current && !placeRef.current && record && isElsewhere(record, recordsRef.current.batches);
        if (elsewhere && !(await holdPlace(opening, record, PAGE_ASK))) return;
        if (askRef.current === null) await editingPlace.look();
        if (over(opening)) return;
        const ask = askRef.current ?? PAGE_ASK;
        const act = ask.act === 'edit' ? await refusedEditAct(versionId) : ask.act;
        if (over(opening)) return;
        // An opening a re-read started was pressed for by nobody, and says nothing (17.1-02). Nor does an arrival while a
        // window on this build has the place: the sentence is for a window on an older build (D-17).
        const unasked = askRef.current === null && (rereadRef.current || editingPlace.seemsElsewhere());
        if (!unasked) onPageStatus(openElsewhereStatus({ act }));
        // One that no longer fits is read here all the same; Discard asks for the version again. A read that fails
        // draws no block and adds nothing to the sentence already said: the next read of the page draws it.
        const kept = record ?? (await read().catch(() => null));
        if (over(opening)) return;
        showKept(kept);
        settled();
        return;
      }
      [record, land] = await Promise.all([read(), readNow()]);
    }
    if (over(opening)) return;
    if (!land()) {
      settled();
      return;
    }
    // The records just read may give a form where the page's own gave none.
    if (!creating && !placeRef.current && opensForm(record)) {
      if (!(await holdPlace(opening, record)) || over(opening)) return;
    }
    await landDraft(record, createDraftAtRead);
  }

  function failed(opening) {
    if (openingRef.current !== opening) return;
    // The store could not be read: a press opens nothing and says so, and so does the page itself over a draft it found.
    if ((askRef.current || claimRef.current) && !goneRef.current) onUnread();
    settled();
  }

  // The end of every opening but the move to a draft's own batch. `open` is the pressed pen's own opener, given only
  // when nothing is kept.
  function settled(open) {
    openingRef.current = null;
    askRef.current = null;
    rereadRef.current = false;
    setPlanRestoring(false);
    setDraftRestoreDone(true);
    open?.();
    if (!isPenOpen()) letGo();
  }

  // Restore (D-15). A draft that no longer fits (an import replaced the
  // version, the batch it corrects is gone) is kept and shown, never deleted;
  // one that fits reopens its pen with the ink and the page notice. Restoring
  // sets state only: nothing is written to versions or batches until the maker
  // presses Save, and nothing is asked (no dialog). The page shows the store's
  // records by now.
  function landDraft(record, createDraftAtRead) {
    const ask = askRef.current;
    // What was pressed, for the address a kept draft takes the maker to.
    const state = ask ? { asked: { act: ask.act, batchId: ask.batchId } } : undefined;
    // An opening nobody pressed for, started by a re-read, takes the focus only from the block.
    const reread = ask === null && rereadRef.current;
    const quiet = ask === null && (rereadRef.current || arrivedQuiet) && !blockHasFocus();
    // A final discard is out or done: restore nothing and announce nothing,
    // but let the persist effect run if the delete then fails.
    if (endedRef.current) {
      settled();
      return;
    }
    if (!record || familyOf(record) === null) {
      if (!creating) storedRef.current = null;
      setMisfit(null);
      settled(ask?.open);
      return;
    }
    // Nothing is restored over a foreign record, and draftStoredRef stays unset
    // so the persist effect neither writes over it nor deletes it (RESEARCH
    // G-1b). A press goes to the edit it met; an `edit` with no button (it came
    // back from the edit page) stays here, or the two pages would send the maker
    // to and fro. So does a press over words typed in Rename, which says so.
    if (isForeign(record)) {
      setMisfit(null);
      if (ask && (ask.act !== 'edit' || ask.open)) {
        if (renameHolds(ask)) {
          settled();
          return;
        }
        // The place is kept until the editor is drawn (flushSync), so that it can take it first.
        const opening = openingRef.current;
        return Promise.resolve(navigate(editPath(recipeId, versionId), { state, flushSync: true })).then(() => {
          if (openingRef.current === opening) settled();
        });
      }
      settled();
      return;
    }
    const fits = fitsPage(record);
    if (creating && !fits) {
      settled();
      return;
    }
    // A creation's payload the editor replaced while the read was out is what
    // the maker typed, and it wins. The record is still in the store, so it is
    // marked as present: the persist effect writes the typed draft over it, or,
    // when the maker cleared it back to blank, deletes it.
    if (creating && createDraftRef.current !== createDraftAtRead) {
      storedRef.current = record;
      draftStoredRef.current = true;
      settled();
      return;
    }
    // The block stays while the Rename form is open: the page reads again when it closes, and opens then.
    if (reread && isRenaming()) {
      settled();
      return;
    }
    // A Correct draft belongs to its own batch's address: the head, the
    // axes snapshot and the amend save all name the batch the URL shows,
    // so this page never edits a batch it is not showing. Opened on any
    // other address of the version, the address is replaced with the
    // batch's own and nothing is restored here; the button pressed travels
    // along, so the page that opens the draft can name it. The persist effect
    // stays off on this instance (draftRestoreDone is not set), so it cannot
    // delete the draft the next instance, keyed by that batch, reads.
    if (!creating && isElsewhere(record, recordsRef.current.batches)) {
      const carried = reread && quiet ? { quiet: true } : state;
      // The page there is told again of a swap, also one it was told of here.
      const unlike = replacesShown(record) || recordsRef.current.swapped;
      return navigate(notebookPath(recipeId, versionId, record.amendingBatchId), { replace: true, state: unlike ? { ...carried, swapped: true } : carried, flushSync: true });
    }
    if (!fits) {
      setMisfit(record);
      if (ask && ask.act !== 'draft') onPageStatus(misfitStatus(record, ask));
      settled();
      return;
    }
    if (holdShut(record)) return;
    draftStoredRef.current = true;
    storedRef.current = record;
    lastTypedRef.current = record;
    landedRef.current = true;
    typedOnRef.current = { restored: record.typedOn };
    setMisfit(null);
    forgetShown();
    setQuietOpen(quiet);
    if (creating) {
      onRestoreCreate(record.payload);
    } else if (record.kind === 'plan') {
      recordsRef.current.onRestorePlan(record.payload, record.penOpenedAt, record.typedOn);
    } else {
      // A new batch's record ('record') opens on any of the version's
      // addresses; a Correct draft ('amend') only on its own batch's,
      // which the redirect above has already settled.
      recordsRef.current.onRestoreRecord(record, ask);
    }
    onPageStatus(keptDraftStatus(record, ask ?? PAGE_ASK));
    settled();
  }

  // The page's own opening, once the version and its batches are read.
  useEffect(() => {
    if (draftRestoreStartedRef.current) return;
    if (!creating && (!version || version.recipeId !== recipeId || loadFailed)) {
      // A page that will not open gives back the place it took for a move.
      if (version !== undefined || loadFailed) letGo();
      return;
    }
    draftRestoreStartedRef.current = true;
    openDraft();
    // openDraft reads the newest render through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, loadFailed, creating, restoreRound]);

  // The claim goes when the pen has closed, and with the page.
  const penOpen = mode !== 'reading';
  // letGo reads refs only; a second run would let the claim go under an open pen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => (penOpen ? letGo : undefined), [penOpen]);
  useEffect(() => {
    goneRef.current = false;
    if (arrivedState?.asked) placeRef.current = place.take(form);
    return () => {
      goneRef.current = true;
      letGo();
    };
    // letGo reads refs only; a second run would let the claim go under an open pen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // What the editing place asks of this page's form (17.1). One object for the page's life, reading the newest render.
  const latestRef = useRef(null);
  const [form] = useState(() => ({
    saving: () => latestRef.current.savingRef.current,
    untouched: () => latestRef.current.untouched(),
    putAway: () => latestRef.current.putAway(),
  }));

  // Whether the store holds what the open form was left with and stands on: the draft, the version, and for a Correct
  // or a tasting its batch. An opening that is out answers no, so that a place once lost never opens its form.
  async function untouched() {
    if (goneRef.current) return true;
    if (openingRef.current) return false;
    if (!isPenOpen()) return true;
    if (!(await writer.untouched())) return false;
    const { version: shown, batches: listed } = recordsRef.current;
    if (!sameRecord(await repository.getVersion(versionId), shown)) return false;
    if (!amendingBatchId) return true;
    return sameRecord(await repository.getBatch(amendingBatchId), listed.find((batch) => batch.id === amendingBatchId));
  }

  // Another window has the place. Closes the form with its draft kept, or drops the opening, and answers what was left;
  // with neither, only what is still being let go.
  function putAway() {
    if (goneRef.current || (!openingRef.current && !isPenOpen())) {
      const done = letGo();
      return done ? { done } : null;
    }
    if (openingRef.current) {
      const ask = lastAskRef.current;
      settled();
      return { kind: 'empty', again: () => openAgain(ask), done: lettingRef.current };
    }
    const words = writer.putAwayDraft();
    // letGo takes the Save that is out, so the claim waits for it; that Save then finds the page is no longer its own.
    const done = letGo();
    savingRef.current = null;
    const closed = onPutAway();
    // A form the page opened by itself was asked for by nobody: the closed one says what opens it.
    const ask = lastAskRef.current ?? closed;
    return { kind: words ? 'draft' : 'empty', again: () => openAgain(ask), done };
  }
  latestRef.current = { savingRef, untouched, putAway };

  // The window widened to 724 or more with a plan record held: read it again
  // through the one restore effect above, which restores it as a fresh load at
  // this width does. heldPlan clears and planRestoring starts in one update, so
  // planGuard never drops between the two.
  useEffect(() => {
    if (keepPlanShut || heldPlan === null) return;
    draftRestoreStartedRef.current = false;
    setHeldPlan(null);
    setPlanRestoring(true);
    setRestoreRound((round) => round + 1);
  }, [keepPlanShut, heldPlan]);

  // Persist: while a pen is open and holds ink, its draft is written 250 ms
  // after the last change; when no pen is open, or the open pen is clean
  // again, the stored draft is deleted. Dirtiness is the two checks the Escape
  // effect below reads (isPenDraftDirty, isDraftDirty), never a third.
  useEffect(() => {
    if (!draftRestoreDone) return undefined;
    const { openPen: persistedPen } = derivePenState({ mode, amendingBatchId });
    if (persistedPen === null) typedOnRef.current = null;
    const typedOn = typedOnRef.current ? typedOnRef.current.restored : (version ?? undefined);
    let record = null;
    if (creating) {
      // A creation is kept until Cancel, even when every field is blank
      // (D-04a): its draft is overwritten, never deleted, by an edit. An edit
      // of a saved version is the exception (D-23, RESEARCH G-7): its
      // cleanPayload is what the version already says, so an edit equal to it
      // builds no record, and the no-record branch below deletes a stored one.
      // An untouched Edit therefore leaves no trace, and a change made back to
      // the saved content ends the edit.
      if (cleanPayload === null || !sameCreateDraft(createDraft, cleanPayload)) {
        record = buildDraftRecord({
          versionId,
          kind: creationKind,
          payload: createDraft,
          now: new Date().toISOString(),
        });
        // An edit record carries the base its edit began from (WR-02), and what the editor said before the typing, so
        // that its own words can be told from the version's once it no longer fits.
        if (creationKind === 'edit') record = { ...record, ...base, typedOn: cleanPayload };
      }
    } else if (persistedPen === 'plan' && isPenDraftDirty(mode, penDraft, version)) {
      record = buildDraftRecord({
        versionId,
        kind: 'plan',
        payload: penDraft,
        penOpenedAt: penOpenedAtRef.current,
        typedOn,
        now: new Date().toISOString(),
      });
    } else if ((persistedPen === 'record' || persistedPen === 'amend') && isDraftDirty(mode, draft, amendBaseline)) {
      record = buildDraftRecord({
        versionId,
        kind: persistedPen,
        payload: draft,
        amendingBatchId,
        amendBaseline,
        amendOpener,
        typedOn,
        now: new Date().toISOString(),
      });
    }
    // Counted whether it hands over a record or clears one: flushAllKeptDrafts
    // and a refused write both read it to tell that the page moved on.
    const last = lastTypedRef.current;
    if (record && last && (landedRef.current || sameRecord(record.payload, last.payload))) record = { ...record, updatedAt: last.updatedAt };
    landedRef.current = false;
    lastTypedRef.current = record;
    generationRef.current += 1;
    if (!record) {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
      pendingDraftRef.current = null;
      if (draftStoredRef.current && !editingPlace.placeGone()) {
        draftStoredRef.current = false;
        deleteOwn().catch(() => {});
      }
      return undefined;
    }
    keepWaiting(record);
    // A final discard is out: hold the newest record, schedule nothing. A
    // failed delete writes it back at once; a successful one drops it.
    if (endedRef.current) return undefined;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(flushInTime, DEBOUNCE_MS);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
    // Runs when what is typed or stored changes; the rest is refs, or fixed for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftRestoreDone, mode, amendingBatchId, penDraft, draft, amendBaseline, amendOpener, version, creating, createDraft]);

  // A page going away inside the debounce window must not lose the last
  // keystrokes: pagehide and a tab going hidden write the waiting record at
  // once, and so does unmounting (best effort at pagehide; IndexedDB may not
  // finish before the page is gone, so up to the last 250 ms of typing can be
  // lost to a hard kill).
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') flushInTime();
    }
    window.addEventListener('pagehide', flushInTime);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const entry = {
      // The words at once; the answer once a Save that is out has ended too.
      flush: () => {
        const words = flushInTime();
        return Promise.resolve(savingRef.current).then(() => words);
      },
      generation: () => generationRef.current,
      waiting: () => inflightRef.current !== null || (!endedRef.current && pendingDraftRef.current !== null),
    };
    keptWriters.add(entry);
    return () => {
      window.removeEventListener('pagehide', flushInTime);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      keptWriters.delete(entry);
      const last = flushInTime();
      unmountWrites.add(last);
      last.then(() => unmountWrites.delete(last));
    };
    // One registration a mount; the writer reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const planGuard = heldPlan !== null || planRestoring || (keepPlanShut && !draftRestoreDone);
  // A page read again takes what is stored for its version now: another window, an Import or another device may have
  // changed it. Below 724 a fitting plan is held, or none. One that no longer fits is shown; one shown that fits again is
  // opened by the page's own opening, and stays shown until that has ended. An opening that is out decides for itself.
  function holdStored({ version: read, recipe: readRecipe, versions: readVersions, batches: readBatches, drafts, catalog: readCatalog }) {
    if (!draftRestoreDone) return;
    const stored = drafts.find((record) => record.versionId === versionId) ?? null;
    const fits = stored !== null && keptDraftFits(stored, { version: read, recipe: readRecipe, versions: readVersions, batches: readBatches, catalog: readCatalog ?? catalog });
    if (keepPlanShut) setHeldPlan(fits && stored.kind === 'plan' ? stored : null);
    if (openingRef.current) return;
    if (stored === null || !(isPenDraft(stored) || (stored.kind === 'edit' && !fits))) setMisfit(null);
    else if (!fits && !isElsewhere(stored, readBatches)) setMisfit(stored);
    else if (misfitRef.current !== null || fitsUnseenRef.current) {
      rereadRef.current = true;
      draftRestoreStartedRef.current = false;
      setRestoreRound((round) => round + 1);
    }
  }

  // Discard: the record on the page and no other, and only while it is the one pressed on (17.1). It waits for the
  // version's claim, so it deletes only while its own block still stands and nothing has opened meanwhile.
  async function discardMisfit(pressed) {
    const shown = misfitRef.current;
    if (shown === null || openingRef.current || discardingRef.current) return;
    if (untoldRef.current || !sameRecord(shown, pressed)) {
      tellSwapped();
      return;
    }
    discardingRef.current = true;
    let again = false;
    let landed = null;
    const claim = await claimDraft(versionId);
    try {
      if (claim === null) {
        if (!goneRef.current) onPageStatus(openElsewhereStatus({ act: 'discard' }));
        return;
      }
      if (goneRef.current || isPenOpen() || openingRef.current) return;
      // Null: a page read again took the block away while the press waited, so the store is only asked why.
      const standing = misfitRef.current === shown;
      if (!standing && misfitRef.current !== null) {
        tellSwapped();
        return;
      }
      let deleted = false;
      if (standing) {
        const out = Promise.resolve().then(() => repository.deleteDraft(versionId, shown.kind, shown));
        // Where a flush looks: the version's claim and an app update wait for the delete.
        landed = out.then(() => true, () => false);
        inflightRef.current = landed;
        deleted = await out;
      }
      // Nothing deleted: another window has ended the draft, or has written another in its place.
      const other = deleted ? null : await repository.getDraft(versionId);
      if (goneRef.current) return;
      if (other) again = standing;
      else {
        onDiscarded();
        setMisfit(null);
        forgetShown();
        onPageStatus(deleted ? DRAFT_DISCARDED_STATUS : DRAFT_GONE_STATUS);
      }
    } catch {
      if (!goneRef.current && misfitRef.current !== null) onPageStatus(DRAFT_NOT_DISCARDED_STATUS);
    } finally {
      if (landed !== null && inflightRef.current === landed) inflightRef.current = null;
      discardingRef.current = false;
      claim?.();
      if (again) {
        openDraft().then(() => {
          if (untoldRef.current && misfitRef.current !== null && !goneRef.current) tellSwapped();
        });
      }
    }
  }
  return { draftRestoreDone, heldPlan, planGuard, misfit, swapped, quietOpen, discardMisfit, holdStored, openDraft };
}
