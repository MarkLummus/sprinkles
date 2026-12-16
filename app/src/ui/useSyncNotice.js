// Phase 17 (SYNC-06, CLASH-02; D-05, D-09, D-10; notices.html): what a recipe's page says when the sync engine
// applied a change that concerns it, and when the page is read again. The words are the board's and are said as
// the page's own notice (the polite status region the page already has, gone after five seconds); nothing here
// shows a kept copy's content, the sentences name the event only (D-05).
//
// The engine's applied state names recipes in three lists, and one rise (its revision going up) can name the
// routed recipe in more than one:
//   keptRecipeIds  a copy was kept after a clash
//   heldRecipeIds  a change is waiting for a pen, a Rename or a kept draft (a guard hold only; a record held for
//                  this device's own waiting change is in no list)
//   recipeIds      the store changed under this recipe
// One sentence is said, by the first list that names the recipe, in that order. The page is read again whenever
// recipeIds names it (or a kept copy's page must show the store's body), but only with no pen and no Rename open:
// under a pen the change only marks the page, and the page is read again once, with its sentence, when the pen
// closes.
import { useEffect, useRef, useState } from 'react';
import { useDeviceState } from './deviceStateContext.js';

export const UPDATED_NOTICE = 'Updated from another device.';
export const PEN_NOTICE = 'Changed on another device. What you typed is kept; the change shows once you save or cancel.';
export const CLASH_NOTICE = 'Changed on two devices. The last change was kept; the other is saved as a copy.';

// Returns the page revision: a number the page puts in its key, so it is read again from the store when it rises.
// `announce(message)` is the page's own notice; `penOpen` is true while a pen or a Rename holds the page.
export function useSyncNotice({ recipeId, penOpen, announce }) {
  const { sync } = useDeviceState();
  const applied = sync?.applied ?? null;
  const revision = applied?.revision ?? 0;
  const [pageRevision, setPageRevision] = useState(0);

  // The revision standing at mount raises nothing; a revision that falls (a new engine) is only taken as the new
  // standing one, so the next rise from it is seen.
  const seenRef = useRef(revision);
  // Read at the moment a revision rises, so the effect below depends on the revision alone.
  const penOpenRef = useRef(penOpen);
  penOpenRef.current = penOpen;
  const announceRef = useRef(announce);
  announceRef.current = announce;
  const recipeIdRef = useRef(recipeId);
  recipeIdRef.current = recipeId;
  // The recipe whose page was marked to be read again when the pen closes, or null.
  const staleRef = useRef(null);

  useEffect(() => {
    if (revision <= seenRef.current) {
      seenRef.current = revision;
      return;
    }
    seenRef.current = revision;
    if (!applied || !recipeId) return;
    const kept = applied.keptRecipeIds?.includes(recipeId) === true;
    const held = applied.heldRecipeIds?.includes(recipeId) === true;
    const listed = applied.recipeIds?.includes(recipeId) === true;
    if (!kept && !held && !listed) return;
    const open = penOpenRef.current;

    if (kept) announceRef.current(CLASH_NOTICE);
    else if (held) announceRef.current(PEN_NOTICE);
    else if (!open) announceRef.current(UPDATED_NOTICE);

    if (open) {
      if (listed) staleRef.current = recipeId;
    } else if (kept || listed) {
      setPageRevision((current) => current + 1);
    }
    // The revision is the only trigger; the lists are read from the state that carried it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision]);

  // A pen or Rename that closes with the page marked: the page is read again once and says so.
  const wasOpenRef = useRef(penOpen);
  useEffect(() => {
    if (wasOpenRef.current && !penOpen && staleRef.current !== null) {
      const marked = staleRef.current;
      staleRef.current = null;
      if (marked === recipeIdRef.current) {
        setPageRevision((current) => current + 1);
        announceRef.current(UPDATED_NOTICE);
      }
    }
    wasOpenRef.current = penOpen;
  }, [penOpen]);

  return pageRevision;
}
