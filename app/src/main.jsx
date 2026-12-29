import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/app.css';
import './styles/shell.css';
import './styles/home.css';
import './styles/notebook.css';
import './styles/print.css';
import { repository } from './store/repository.js';
import { seedIfEmpty } from './store/seed.js';
import { firstDamagedTable, bootDamagedLine } from './store/seedTables.js';
import { readSeedTables, catalogFrom } from './store/catalog.js';
import { CatalogProvider } from './ui/CatalogContext.jsx';
import { flushAllKeptDrafts } from './ui/useKeptDraft.js';
import { updateFreed } from './ui/shellUpdate.js';
import { App } from './router.jsx';
// Phase 16: the one importer of the first copy's panel, read only inside the branch __CENTRAL_STORE__
// makes live (vite.config.js, review K47). With the switch off the branch is dead and the bundler leaves
// FirstCopyPanel.jsx and src/central/ out of the build (review round 2 A23, Q5).
import { FirstCopyProvider } from './ui/FirstCopyPanel.jsx';
// Phase 16 (STORE-04): likewise the one importer of DeviceState.jsx, mounted only on a device that has joined.
import { DeviceStateProvider } from './ui/DeviceState.jsx';
import { registerSW } from 'virtual:pwa-register';
import { startNewBuildWatch } from './offline/newBuild.js';
import { openFailureLine } from './store/openFailure.js';
import { askToKeepStorage } from './offline/persistence.js';

const root = createRoot(document.getElementById('root'));

// Wording approved by Mark (2026-10-11): decide-boot-blocked-line.
const STORE_BLOCKED_LINE = 'Close other Sprinkles tabs to finish updating.';

root.render(<p className="app-boot">Opening your recipes…</p>);

// The worker registers whatever the store does; a waiting build is offered by plan 15-07's Update.
startNewBuildWatch(registerSW);

// D-10: ask the browser, silently, to keep this storage on every open until it has agreed. Not awaited:
// nothing waits on the answer, and the policy page reads it when it is shown.
askToKeepStorage();

// Another tab on an older database version holds the upgrade up (WR-08): say
// what to do. The open then finishes on its own once that tab closes.
repository.onBlocked(() => {
  root.render(<p className="app-boot">{STORE_BLOCKED_LINE}</p>);
});

// Another tab opened a newer database version (WR-08): every kept draft is written, and typed text that no draft
// keeps is ended by the maker, before this tab closes its connection and reloads onto the new build.
repository.beforeStepAside(flushAllKeptDrafts, updateFreed);

// A build with the central store tells the device's other tabs of each Save and Clear, ids only, so their pages read again.
if (__CENTRAL_STORE__ && typeof BroadcastChannel === 'function') repository.connectOtherTabs(new BroadcastChannel('sprinkles-store'));

let lists;
let joined = true;
try {
  // A build with the central store seeds the reference tables only: the first copy brings every record,
  // so no record seed runs where it could write over a record saved meanwhile (review round 2 A4, A24).
  await seedIfEmpty(repository, { records: !__CENTRAL_STORE__ });
  lists = await readSeedTables(repository);
  // Whether this device has ever joined, read here so a failed read shows the line below and never
  // "Opening your recipes…" for good (review round 2 A25).
  if (__CENTRAL_STORE__) joined = (await repository.deviceSyncState()) != null;
} catch (err) {
  root.render(<p className="app-boot">{openFailureLine(err)}</p>);
  throw err;
}

// A seed table with a damaged row stops the app opening (D-17): one plain line
// naming the table, and the rows logged for whoever has to look. No half-working
// catalog is mounted.
const damaged = firstDamagedTable(lists);
if (damaged) {
  console.error(`The ${damaged.table} table has a damaged entry:`, damaged.errors);
  root.render(<p className="app-boot">{bootDamagedLine(damaged.word)}</p>);
} else if (__CENTRAL_STORE__) {
  // A device that has never joined opens on Getting your copy under the wordmark-only bar (SYNC-01, D-14);
  // Start loads the address it was opened at afresh.
  const openedAt = window.location.pathname + window.location.search + window.location.hash;
  root.render(
    <StrictMode>
      <FirstCopyProvider repository={repository} joined={joined} openedAt={openedAt}>
        <CatalogProvider initialCatalog={catalogFrom(lists)}>
          {/* A device that has joined asks the central store once when it opens and counts what waits; a
              device with no copy has nothing to ask about and mounts none (it joins through Start's full
              reload, so this is never stale within a page's life). */}
          {joined ? (
            <DeviceStateProvider repository={repository}>
              <App />
            </DeviceStateProvider>
          ) : (
            <App />
          )}
        </CatalogProvider>
      </FirstCopyProvider>
    </StrictMode>,
  );
} else {
  root.render(
    <StrictMode>
      <CatalogProvider initialCatalog={catalogFrom(lists)}>
        <App />
      </CatalogProvider>
    </StrictMode>,
  );
}
