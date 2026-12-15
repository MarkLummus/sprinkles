// Phase 16 (STORE-04, D-08): the device state's context and the one hook the Shell and the This device page
// read it through. It imports nothing of the central code and nothing of DeviceState.jsx, so a module that
// only asks "is this device behind" does not pull the central store into a build made without it (the same
// split as firstCopyContext.js): DeviceState.jsx, which alone reaches src/central/, is imported by
// src/main.jsx alone, and only inside the branch the build switch makes live.
import { createContext, useContext } from 'react';

export const DeviceStateContext = createContext(null);

// With no provider mounted (every default build, a device with no copy, and every test that renders the
// Shell alone) the device is not behind and nothing waits: the bar is as before Phase 16. Nothing is known
// against a central store either, so the This device page shows its Page title only.
const NO_PROVIDER = { behind: false, waiting: 0, known: false };

export function useDeviceState() {
  return useContext(DeviceStateContext) ?? NO_PROVIDER;
}
