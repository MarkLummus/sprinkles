// Phase 16 (K53): the one Update every page presses through. The Shell owns the one useNewBuild() call and
// provides { shown, busy, refused, press }, press being the bar's own pressUpdate, which says the page
// notice in the built words when the kept drafts cannot be written. Every other Update (the Too old
// panel, This device) presses through it, so every Update reads Updating together and back to Update
// together, and a refusal is said once. With no Shell above, nothing is shown and a press does nothing.
import { createContext, useContext } from 'react';

export const ShellUpdateContext = createContext({ shown: false, busy: false, refused: false, press: async () => {} });

export function useShellUpdate() {
  return useContext(ShellUpdateContext);
}
