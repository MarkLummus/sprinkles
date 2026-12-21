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
//
// A Save made in another tab of this device (the device state's subscribeOtherTabs: ids only, from repository.js)
// reads the page again when it names the recipe on screen, or every recipe, with no sentence: it was the maker's own
// save, and the sentences above name another device. Under a pen or a Rename it only marks the page, and the page is
// read again once, in silence, when that closes; the typed words are never touched.
//
// A pen that held a change and is left for another version (Save as new version) lets the change land on the old
// version after the page has moved on. That landing reads the page again, with no sentence: "Version saved." is the
// true one on the new version's page, and the pen sentence already told the maker the change shows once they save or
// cancel. A pen that closes on the same version (Cancel) still says "Updated from another device." (K28).
//
// A page read again is mounted afresh (the route keys it by this revision), so keyboard focus would fall to the
// body. Every re-read goes through one step that first calls the caller's onReread(next), where the route notes the
// control that has focus (focusPlace) and hands it to the page that mounts (returnFocus), so focus stays where it was.
import { useEffect, useRef, useState } from 'react';
import { useDeviceState } from './deviceStateContext.js';

export const UPDATED_NOTICE = 'Updated from another device.';
export const PEN_NOTICE = 'Changed on another device. What you typed is kept; the change shows once you save or cancel.';
export const CLASH_NOTICE = 'Changed on two devices. The last change was kept; the other is saved as a copy.';

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';

// What a control is, to find it again in a page built afresh: its tag, role, aria-label and words.
function signatureOf(element) {
  return [element.tagName, element.getAttribute('role') ?? '', element.getAttribute('aria-label') ?? '', (element.textContent ?? '').trim()].join('\u0000');
}

// The control inside `root` that has focus, as a plain object to find it again by; null when focus is on the body,
// outside the root, or on something the list of focusable elements does not hold. Only reads the DOM.
export function focusPlace(root) {
  if (!root) return null;
  const active = document.activeElement;
  if (!active || active === document.body || !root.contains(active)) return null;
  const list = [...root.querySelectorAll(FOCUSABLE)];
  const index = list.indexOf(active);
  if (index < 0) return null;
  const signature = signatureOf(active);
  const nth = list.slice(0, index).filter((element) => signatureOf(element) === signature).length;
  return { signature, nth, index, length: list.length };
}

// Focus the control `place` names in `root`: the one with the same signature at the same place among its kind, else,
// when the number of focusable elements is unchanged, the one at the same position. With no such control nothing is
// done. Returns whether the control now has focus.
export function returnFocus(root, place) {
  if (!root || !place) return false;
  const list = [...root.querySelectorAll(FOCUSABLE)];
  let target = list.filter((element) => signatureOf(element) === place.signature)[place.nth];
  if (!target && list.length === place.length) target = list[place.index];
  if (!target) return false;
  target.focus();
  return document.activeElement === target;
}

// Returns the page revision: a number the page puts in its key, so it is read again from the store when it rises.
// `announce(message)` is the page's own notice; `penOpen` is true while a pen or a Rename holds the page.
// `onReread(next)`, when given, is called just before the revision rises to `next`. `versionId` is the version on
// screen and `holdKey` the `tbl:id` key the route's open pen or Rename holds (null when none).
export function useSyncNotice({ recipeId, versionId, holdKey = null, penOpen, announce, onReread }) {
  const { sync, subscribeOtherTabs } = useDeviceState();
  const applied = sync?.applied ?? null;
  const revision = applied?.revision ?? 0;
  const [pageRevision, setPageRevision] = useState(0);
  // The one step that reads the page again: the caller is told the revision about to be set, then it is set.
  const revisionRef = useRef(0);
  const onRereadRef = useRef(onReread);
  onRereadRef.current = onReread;
  const rereadRef = useRef(() => {});
  rereadRef.current = () => {
    const next = revisionRef.current + 1;
    revisionRef.current = next;
    onRereadRef.current?.(next);
    setPageRevision(next);
  };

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
  // The same, for a save made in another tab of this device: the page is read again then, with no sentence.
  const ownStaleRef = useRef(null);
  const versionIdRef = useRef(versionId);
  versionIdRef.current = versionId;
  // Set when a hold that had a change held ends: the key and the version the page showed while it held. The first
  // rise that names the recipe spends it. Read under the rise, so it is not cleared by the held list changing.
  const leftHoldRef = useRef(null);
  const heldRef = useRef(sync?.held);
  heldRef.current = sync?.held;
  const holdRef = useRef({ key: holdKey, versionId });

  // The hold changed from K to K2. A new hold (K2) clears the mark first; then a K that had a change held leaves the
  // mark. The route can pass the new version's key for one render before the pen closes: that key was never held and
  // cannot end the mark, so the order is clear, then set, and the version kept for K is the one shown when K began.
  useEffect(() => {
    const before = holdRef.current;
    if (before.key === holdKey) return;
    if (holdKey !== null) leftHoldRef.current = null;
    if (before.key !== null && Array.isArray(heldRef.current) && heldRef.current.some((entry) => entry.key === before.key)) {
      leftHoldRef.current = { key: before.key, versionId: before.versionId };
    }
    holdRef.current = { key: holdKey, versionId };
    // Only the key's change is an event; the version is read at that render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdKey]);

  const lastRecipeRef = useRef(recipeId);
  useEffect(() => {
    if (lastRecipeRef.current !== recipeId) {
      leftHoldRef.current = null;
      ownStaleRef.current = null;
    }
    lastRecipeRef.current = recipeId;
  }, [recipeId]);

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
    const left = leftHoldRef.current;
    leftHoldRef.current = null;

    if (kept) announceRef.current(CLASH_NOTICE);
    else if (held) announceRef.current(PEN_NOTICE);
    else if (!open && !(left && left.versionId !== versionIdRef.current)) announceRef.current(UPDATED_NOTICE);

    if (open) {
      if (listed) staleRef.current = recipeId;
    } else if (kept || listed) {
      rereadRef.current();
    }
    // The revision is the only trigger; the lists are read from the state that carried it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision]);

  // Another tab of this device saved: a page that is not held reads again at once, a held one is marked.
  useEffect(() => {
    if (typeof subscribeOtherTabs !== 'function') return undefined;
    return subscribeOtherTabs((event) => {
      const shown = recipeIdRef.current;
      if (!shown) return;
      if (Array.isArray(event.recipeIds) && !event.recipeIds.includes(shown)) return;
      if (penOpenRef.current) ownStaleRef.current = shown;
      else rereadRef.current();
    });
  }, [subscribeOtherTabs]);

  // A pen or Rename that closes with the page marked: the page is read again once, and says so when another device's
  // change marked it (a save of this device's own, from another tab, says nothing).
  const wasOpenRef = useRef(penOpen);
  useEffect(() => {
    if (wasOpenRef.current && !penOpen && (staleRef.current !== null || ownStaleRef.current !== null)) {
      const marked = staleRef.current;
      const markedOwn = ownStaleRef.current;
      staleRef.current = null;
      ownStaleRef.current = null;
      if (marked === recipeIdRef.current || markedOwn === recipeIdRef.current) {
        rereadRef.current();
        if (marked === recipeIdRef.current) announceRef.current(UPDATED_NOTICE);
      }
    }
    wasOpenRef.current = penOpen;
  }, [penOpen]);

  return pageRevision;
}
