// Phase 16 (SYNC-01, D-14): the first copy's context and the one hook the shell and the policy page read it
// through. It imports nothing of the central code and nothing of FirstCopyPanel.jsx, so a module that only
// asks "is there a copy yet" does not pull the central store into a build that was made without it (review
// round 2 A23, F5): FirstCopyPanel.jsx, which alone reaches src/central/, is imported by src/main.jsx alone.
import { createContext, useContext } from 'react';

export const FirstCopyContext = createContext(null);

// With no provider mounted (every build made without SPRINKLES_CENTRAL, and every test that renders the
// shell alone) there is no central store and the device counts as joined, which is the shell as before
// Phase 16 (review K50).
const NO_PROVIDER = { central: false, joined: true };

export function useFirstCopy() {
  return useContext(FirstCopyContext) ?? NO_PROVIDER;
}
