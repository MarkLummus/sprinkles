// Phase 16 (K53): the one Update every page presses through. The Shell owns the one useNewBuild() call and
// provides { shown, offered, busy, refused, press }, press being the bar's own pressUpdate, which says the page
// notice in the built words when the kept drafts cannot be written. Every other Update (the Too old
// panel, This device) presses through it, so every Update reads Updating together and back to Update
// together, and a refusal is said once. `offered` is true while a new build waits, whether or not the bar shows Update
// (below 724 it does not), so a page below 724 can stand the page's own Update (Phase 17, plan 17-11). With no Shell
// above, nothing is shown or offered and a press does nothing.
import { createContext, useContext } from 'react';

export const ShellUpdateContext = createContext({ shown: false, offered: false, busy: false, refused: false, press: async () => {} });

export function useShellUpdate() {
  return useContext(ShellUpdateContext);
}
