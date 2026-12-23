// Phase 15 (OFFL-02, D-05 to D-08): the page's view of the new-build offer. `offered` is a new build
// waiting, or having taken another tab over (that tab keeps its offer until its own press, D-08);
// `take` is the Update press, which writes every kept draft first (plan 15-13's flushAllKeptDrafts) and
// reloads only on a true answer. `busy` is the pressed look held while it runs; it goes back to rest on
// every result but 'reloaded', so a failed write or a slow takeover leaves the offer standing. take()
// resolves with the press's result; `refused` turns true once a press ends in 'flush-failed' and stays
// true while the offer stands, set in the same step that clears busy so no render shows busy back at
// rest with refused still false (look-update-why-line; 15-REVIEW.md IN-01, IN-06). A form holding typed
// text (shellUpdate.js's useHoldUpdate) makes the flush answer false too, so it refuses the same way.
import { useCallback, useState, useSyncExternalStore } from 'react';
import { newBuildSnapshot, subscribeNewBuild, takeNewBuild } from '../offline/newBuild.js';
import { flushAllKeptDrafts } from './useKeptDraft.js';
import { updateHeldLine } from './shellUpdate.js';

// The holds are read after the drafts' answer, with nothing awaited between, so text typed while a write
// was out still counts.
const flushForUpdate = async () => (await flushAllKeptDrafts()) && updateHeldLine() === null;

export function useNewBuild() {
  const snapshot = useSyncExternalStore(subscribeNewBuild, newBuildSnapshot, newBuildSnapshot);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);
  const take = useCallback(async () => {
    setBusy(true);
    let result;
    try {
      result = await takeNewBuild({ flush: flushForUpdate });
    } catch {
      result = 'flush-failed';
    }
    if (result === 'flush-failed') setRefused(true);
    if (result !== 'reloaded') setBusy(false);
    return result;
  }, []);
  return { offered: snapshot.waiting || snapshot.controlledByNew, busy, refused, take };
}
