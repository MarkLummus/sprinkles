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
import { App } from './router.jsx';
import { registerSW } from 'virtual:pwa-register';
import { startNewBuildWatch } from './offline/newBuild.js';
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

// Another tab opened a newer database version (WR-08): every kept draft is
// written before this tab closes its connection and reloads onto the new build.
repository.beforeStepAside(flushAllKeptDrafts);

let lists;
try {
  await seedIfEmpty(repository);
  lists = await readSeedTables(repository);
} catch (err) {
  root.render(<p className="app-boot">Couldn’t open your recipes. Try reloading.</p>);
  throw err;
}

// A seed table with a damaged row stops the app opening (D-17): one plain line
// naming the table, and the rows logged for whoever has to look. No half-working
// catalog is mounted.
const damaged = firstDamagedTable(lists);
if (damaged) {
  console.error(`The ${damaged.table} table has a damaged entry:`, damaged.errors);
  root.render(<p className="app-boot">{bootDamagedLine(damaged.word)}</p>);
} else {
  root.render(
    <StrictMode>
      <CatalogProvider initialCatalog={catalogFrom(lists)}>
        <App />
      </CatalogProvider>
    </StrictMode>,
  );
}
