// Phase 15 (OFFL-02, D-05 to D-08): the page's view of the new-build offer. `offered` is a new build
// waiting, or having taken another tab over (that tab keeps its offer until its own press, D-08);
// `take` is the Update press, which writes every kept draft first (plan 15-13's flushAllKeptDrafts) and
// reloads only on a true answer. `busy` is the pressed look held while it runs; it goes back to rest on
// every result but 'reloaded', so a failed write or a slow takeover leaves the offer standing.
import { useCallback, useState, useSyncExternalStore } from 'react';
import { newBuildSnapshot, subscribeNewBuild, takeNewBuild } from '../offline/newBuild.js';
import { flushAllKeptDrafts } from './useKeptDraft.js';

export function useNewBuild() {
  const snapshot = useSyncExternalStore(subscribeNewBuild, newBuildSnapshot, newBuildSnapshot);
  const [busy, setBusy] = useState(false);
  const take = useCallback(async () => {
    setBusy(true);
    let result;
    try {
      result = await takeNewBuild({ flush: flushAllKeptDrafts });
    } catch {
      result = 'flush-failed';
    }
    if (result !== 'reloaded') setBusy(false);
  }, []);
  return { offered: snapshot.waiting || snapshot.controlledByNew, busy, take };
}
