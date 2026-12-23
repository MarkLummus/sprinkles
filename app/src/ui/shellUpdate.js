// Phase 16 (K53): the one Update every page presses through. The Shell owns the one useNewBuild() call and
// provides { shown, offered, busy, refused, press }, press being the bar's own pressUpdate, which says the page
// notice in the built words when the kept drafts cannot be written. Every other Update (the Too old
// panel, This device) presses through it, so every Update reads Updating together and back to Update
// together, and a refusal is said once. `offered` is true while a new build waits, whether or not the bar shows Update
// (below 724 it does not), so a page below 724 can stand the page's own Update (Phase 17, plan 17-11). With no Shell
// above, nothing is shown or offered and a press does nothing.
import { createContext, useContext, useEffect } from 'react';
import { creationTitle } from '../domain/creation.js';

export const ShellUpdateContext = createContext({ shown: false, offered: false, busy: false, refused: false, press: async () => {} });

export function useShellUpdate() {
  return useContext(ShellUpdateContext);
}

// A hold is a form's word that it has typed text a reload would lose, given as the sentence a refused press
// says. It stands while the form passes a line, and ends when the form passes null or goes.
const holds = new Set();

export function useHoldUpdate(line) {
  useEffect(() => {
    if (line === null) return undefined;
    const hold = { line };
    holds.add(hold);
    return () => {
      holds.delete(hold);
    };
  }, [line]);
}

// The first hold's sentence, or null when nothing holds Update.
export function updateHeldLine() {
  return holds.values().next().value?.line ?? null;
}

export function renameUpdateBlockedStatus(name) {
  return `Save or cancel your changes to ${creationTitle(name)} before updating.`;
}

export const NEW_RECIPE_UPDATE_BLOCKED_STATUS = 'Start or cancel the new recipe before updating.';
