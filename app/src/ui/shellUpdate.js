// Phase 16 (K53): the one Update every page presses through. The Shell owns the one useNewBuild() call and
// provides { shown, offered, busy, refused, press }, press being the bar's own pressUpdate, which says the page
// notice in the built words when the kept drafts cannot be written. Every other Update (the Too old
// panel, This device) presses through it, so every Update reads Updating together and back to Update
// together, and a refusal is said once. `offered` is true while a new build waits, whether or not the bar shows Update
// (below 724 it does not), so a page below 724 can stand the page's own Update (Phase 17, plan 17-11). With no Shell
// above, nothing is shown or offered and a press does nothing.
import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import { creationTitle } from '../domain/creation.js';

export const ShellUpdateContext = createContext({ shown: false, offered: false, busy: false, refused: false, press: async () => {} });

export function useShellUpdate() {
  return useContext(ShellUpdateContext);
}

// A hold is a form's word that it has typed text a reload would lose, given as the sentence a refused press
// says. It stands while the form passes a line, and ends when the form passes null or goes.
const holds = new Set();
const waiters = new Set();

export function useHoldUpdate(line) {
  useEffect(() => {
    if (line === null) return undefined;
    const hold = { line };
    holds.add(hold);
    return () => {
      holds.delete(hold);
      if (holds.size > 0) return;
      for (const go of waiters) go();
      waiters.clear();
    };
  }, [line]);
}

// The first hold's sentence, or null when nothing holds Update.
export function updateHeldLine() {
  return holds.values().next().value?.line ?? null;
}

// For a window stepping aside for a newer database: null with no hold, else a promise that settles when none is left.
// A hold may be put back in the same commit, so the one who waits looks again.
export function updateFreed() {
  return holds.size === 0 ? null : new Promise((resolve) => waiters.add(resolve));
}

export function renameUpdateBlockedStatus(name) {
  return `Save or cancel your changes to ${creationTitle(name)} before updating.`;
}

export const NEW_RECIPE_UPDATE_BLOCKED_STATUS = 'Start or cancel the new recipe before updating.';

// Whether the browser says it has a connection, read through the window's online and offline events so what the bar
// says turns Offline when the connection drops with no other render (review K55). The offline event starts no run.
function subscribeOnline(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}
const readOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);
export const useOnline = () => useSyncExternalStore(subscribeOnline, readOnline, () => true);

// The Shell's own Import press, for a page that offers Import (This device, 261225-041).
export const ShellImportContext = createContext(() => {});

// What holds an Import back, as the Shell and This device both read it (261225-041): the kept drafts (keptDrafts) and
// the number of unsent changes (unsentForImport), read together when the reader mounts, when a draft or the store
// changes, when the page becomes visible and when the engine's `waiting` count moves, which is all this window hears
// of another window's send. Only the newest read lands; apply(drafts, unsent) gets null for a read that failed. A
// repository without these methods holds nothing and signals nothing. Answers a call that reads now and resolves when
// the answer has been applied, a newer read's if one overtook it (17.1: Import after Use it here).
export function useImportHolds(repository, apply, waiting) {
  const applyRef = useRef(apply);
  applyRef.current = apply;
  const loadRef = useRef(() => Promise.resolve());
  useEffect(() => {
    let newest = 0;
    let latest = Promise.resolve();
    let over = false;
    const load = () => {
      newest += 1;
      const mine = newest;
      const read = (work) => Promise.resolve().then(work).catch(() => null);
      latest = Promise.all([read(() => repository.keptDrafts?.() ?? []), read(() => repository.unsentForImport?.() ?? 0)]).then(([drafts, unsent]) => {
        if (over) return undefined;
        if (mine !== newest) return latest;
        applyRef.current(drafts, unsent);
        return undefined;
      });
    };
    // load itself answers nothing: it is also every signal's listener.
    loadRef.current = () => {
      load();
      return latest;
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    load();
    const unsubscribeDrafts = repository.subscribeDraftChange?.(load);
    const unsubscribeStore = repository.subscribeStoreChange?.(load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      over = true;
      loadRef.current = () => Promise.resolve();
      unsubscribeDrafts?.();
      unsubscribeStore?.();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [repository]);
  const waitingRef = useRef(waiting);
  useEffect(() => {
    if (waitingRef.current === waiting) return;
    waitingRef.current = waiting;
    loadRef.current();
  }, [waiting]);
  return () => loadRef.current();
}
