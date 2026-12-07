// 261207-dot: another tab on a newer database version must not cost this tab its last typing.
// Claim 4 of the 2026-12-07 state machine audit, measured with the field's value at the moment the old
// tab's connection closes. Tab A and tab B share one browser context on the build under test
// (PROBE_DIST). B has typing still inside the draft writer's debounce while A presses Update into a
// scratch build whose DB_VERSION is one higher (a copy of app/ made here; the checkout's app/ is never
// edited and its DB_VERSION never moves). The newer build's open sends B a versionchange: B must write
// its kept drafts through its still-open connection, then close and reload.
//
// Every result is Playwright WebKit or desktop Chrome and is device-unverified.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build of the tree under test> WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" \
//     node .planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs
//
// Output lines: PASS <check> [engine]; FAIL <check> [engine] with the values; NOTE lines with the boot
// lines tab A showed. The last line is STEP-ASIDE PASS <n> (exit 0) or STEP-ASIDE FAIL <m> (exit 1).
// Four checks per engine:
//   1. typing was still inside the debounce when the newer build arrived (else the run proves nothing);
//   2. the stored record draft equals the field's value at the moment the connection closed;
//   3. B reopened on the newer build with that text in its field;
//   4. A, which pressed Update, opened the newer build with the app drawn.
import { cpSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { DIST, SCRATCH, check, freePort, nudge, openControlled, sleep, startServer, tally, waitForUpdate, within } from '../../phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..', '..', 'app');
const FIELD = 'textarea[aria-label="At the machine"]';
const FIRST_LINE = 'tab B line';

// The newer build: a copy of app/ (no node_modules) whose DB_VERSION is one higher, plus a marker.
function buildNewer() {
  const copy = path.join(SCRATCH, 'app-dot-v11');
  const out = path.join(SCRATCH, 'dist-dot-v11');
  rmSync(copy, { recursive: true, force: true });
  rmSync(out, { recursive: true, force: true });
  cpSync(APP, copy, { recursive: true, filter: (src) => !['node_modules', 'dist', '.vite'].includes(path.basename(src)) });
  symlinkSync(path.join(APP, 'node_modules'), path.join(copy, 'node_modules'));
  const dbPath = path.join(copy, 'src', 'store', 'db.js');
  const source = readFileSync(dbPath, 'utf8');
  const declaration = source.match(/export const DB_VERSION = (\d+);/);
  if (!declaration) throw new Error('no DB_VERSION declaration found in the copy of db.js');
  writeFileSync(dbPath, source.replace(declaration[0], `export const DB_VERSION = ${Number(declaration[1]) + 1};`));
  const mainPath = path.join(copy, 'src', 'main.jsx');
  writeFileSync(mainPath, `${readFileSync(mainPath, 'utf8')}\nglobalThis.__dotNewer = true;\n`);
  const built = spawnSync(process.execPath, [path.join(copy, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: copy, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (built.status !== 0) throw new Error(`the newer build did not build: ${(built.stderr || built.stdout).split('\n').slice(-8).join(' | ')}`);
  return out;
}

// Records every text the boot paragraph shows, in sessionStorage, across reloads of the tab.
function recordBootLines() {
  const note = () => {
    const text = document.querySelector('.app-boot')?.textContent;
    if (!text) return;
    try {
      const all = JSON.parse(sessionStorage.getItem('dot-boot-lines') || '[]');
      if (all[all.length - 1] !== text) {
        all.push(text);
        sessionStorage.setItem('dot-boot-lines', JSON.stringify(all));
      }
    } catch {
      /* storage not available yet */
    }
  };
  new MutationObserver(note).observe(document, { subtree: true, childList: true, characterData: true });
}

async function walk(engine, launcher, launchOptions, distNewer) {
  const tag = ` [${engine}]`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`dot-${engine}-a`, DIST, port);
  const browser = await launcher.launch(launchOptions);
  try {
    const { context, page: a } = await openControlled(browser, base);
    await context.addInitScript(recordBootLines);
    // A reload so the init script runs on A's document too.
    await a.reload({ waitUntil: 'load' });
    await a.waitForSelector('.shell', { timeout: 20000 });

    const b = await context.newPage();
    await b.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load' });
    await b.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await b.getByRole('button', { name: 'Record another', exact: true }).click();
    await b.locator(FIELD).click();
    await b.keyboard.type(FIRST_LINE);
    await sleep(600);

    await server.stop();
    server = await startServer(`dot-${engine}-b`, distNewer, port);
    await nudge(a);
    await waitForUpdate(a, 15000);

    // In B: note the field at the moment the connection closes, and keep typing every 40 ms until then.
    await b.evaluate(() => {
      sessionStorage.removeItem('dot-at-close');
      sessionStorage.removeItem('dot-typed');
      const field = () => document.querySelector('textarea[aria-label="At the machine"]');
      const original = IDBDatabase.prototype.close;
      IDBDatabase.prototype.close = function close(...args) {
        if (!window.__dotClosed) {
          sessionStorage.setItem('dot-at-close', field()?.value ?? '');
          window.__dotClosed = true;
        }
        return original.apply(this, args);
      };
      const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      let n = 0;
      const timer = setInterval(() => {
        if (window.__dotClosed || n >= 100) {
          clearInterval(timer);
          return;
        }
        n += 1;
        const el = field();
        setValue.call(el, `${el.value}${n % 10}`);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        sessionStorage.setItem('dot-typed', el.value);
      }, 40);
    });
    await sleep(200);
    await a.click('.shell__tools > button.sc-barbtn');

    const newerDrawn = (page) => page.waitForFunction(() => globalThis.__dotNewer === true && document.querySelector('.shell') !== null, null, { timeout: 20000 });
    const aDrew = await newerDrawn(a).then(() => true, () => false);
    const bDrew = await newerDrawn(b).then(() => true, () => false);

    const atClose = await b.evaluate(() => sessionStorage.getItem('dot-at-close'));
    const typed = await b.evaluate(() => sessionStorage.getItem('dot-typed'));
    const fieldNow = await b.waitForSelector(FIELD, { timeout: 5000 }).then(() => b.locator(FIELD).inputValue(), () => null);
    const stored = await b.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const open = indexedDB.open('sprinkles');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const all = db.transaction('drafts').objectStore('drafts').getAll();
            all.onsuccess = () => {
              db.close();
              resolve(all.result.filter((r) => r.kind === 'record').map((r) => r.payload?.atTheMachine ?? null));
            };
            all.onerror = () => reject(all.error);
          };
        }),
    );
    const bootLines = await a.evaluate(() => sessionStorage.getItem('dot-boot-lines'));

    check(atClose !== null && atClose.length > FIRST_LINE.length, `typing was still inside the debounce when the newer build arrived${tag}`, `field at close ${JSON.stringify(atClose)}`);
    const storedValue = stored[0] ?? null;
    check(
      atClose !== null && stored.includes(atClose),
      `the other tab wrote its typing before stepping aside${tag}`,
      `field at close ${JSON.stringify(atClose)} (${atClose?.length} chars), stored ${JSON.stringify(storedValue)} (${storedValue?.length} chars), chars lost ${atClose !== null && storedValue !== null ? atClose.length - storedValue.length : 'n/a'}, last typed ${JSON.stringify(typed)}`,
    );
    check(bDrew && atClose !== null && fieldNow === atClose, `the other tab reopened on the newer build with its typing${tag}`, `newer build drawn ${bDrew}, field now ${JSON.stringify(fieldNow)}, wanted ${JSON.stringify(atClose)}`);
    check(aDrew, `the pressing tab opened the newer build${tag}`, 'A did not show the newer build with the app drawn within 20 s');
    console.log(`NOTE boot lines tab A showed${tag}: ${bootLines}`);
    await context.close().catch(() => {});
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch(() => {});
  }
}

const distNewer = buildNewer();
for (const [engine, launcher, options] of [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
]) {
  try {
    await within(180000, walk(engine, launcher, options, distNewer), `the ${engine} walk`);
  } catch (error) {
    check(false, `the ${engine} walk finished [${engine}]`, error.stack.split('\n').slice(0, 4).join(' | '));
  }
}
const { passes, failures } = tally();
console.log(failures === 0 ? `STEP-ASIDE PASS ${passes}` : `STEP-ASIDE FAIL ${failures}`);
process.exit(failures === 0 ? 0 : 1);
