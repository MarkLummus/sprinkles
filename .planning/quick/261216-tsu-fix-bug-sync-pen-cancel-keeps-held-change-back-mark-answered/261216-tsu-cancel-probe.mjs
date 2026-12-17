// Quick task 261216-tsu: does Cancel show another device's held change at once, on Rename and on the edit route?
//
// This is the quick task's own probe, not a phase walk. Two devices of one maker (A and B) run against a switch-on
// build through the dev entry the 17 walk starts. Another device's change is held under B's open form (Rename, or the
// edit route /notebook/:recipeId/:versionId/edit); B then presses Cancel and the probe watches B's syncMeta row for
// the held `incoming` to go, for six seconds, with no nudge and no run asked for. It prints, per case and engine:
//   PROBE <engine> <case> held under the open form: yes|no
//   PROBE <engine> <case> LANDED <ms> ms | LANDED-BY-RUN <ms> ms, <k> requests | STILL HELD 6 s after Cancel
//
// Usage from the repo root (as the walk takes them):
//   TMPDIR=<scratch> PROBE_DIST=<switch-on build> WRANGLER=<app/node_modules/.bin/wrangler> \
//     node .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs \
//       [--engine=webkit|chrome]
//
// It reaches only the local dev entry the walk starts (every CLOUDFLARE_ variable removed) and writes only under
// os.tmpdir(). Nothing under app/ is edited to make a step reachable.
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import {
  DIST,
  freePort,
  joinPair,
  nudge,
  openRecipe,
  poll,
  readDb,
  readNotice,
  saveOverWithGrams,
  sleep,
  startEntry,
  stopEntry,
  waitBar,
} from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

// The walk's own pen recipe and version (17-sync-walk.mjs lines 895-896; not exported there).
const PEN_RECIPE = 'standard-base';
const PEN_VERSION = 'standard-base-v2';

const ENGINES = [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
];
const ONLY = process.argv.find((arg) => arg.startsWith('--engine='))?.slice('--engine='.length);

// The walk's reader of the sucrose row, as the page shows it (17-sync-walk.mjs lines 920-924; not exported there).
const sucroseOnPage = (page) =>
  page.evaluate(() => {
    const rows = [...document.querySelectorAll('tr, li')].filter((row) => /Sucrose/.test(row.textContent));
    return rows.map((row) => row.textContent.replace(/\s+/g, ' ').trim()).slice(0, 2);
  });

const isApi = (url) => {
  const { pathname } = new URL(url);
  return pathname === '/api' || pathname.startsWith('/api/');
};

const metaRow = async (page, key) => ((await readDb(page, ['syncMeta'])).stores.syncMeta ?? []).find((row) => row.key === key) ?? null;

// Waits (up to 20 s) for the held incoming on the row, then prints whether it was held.
async function heldUnderForm(page, engine, label, key) {
  const held = await poll(() => metaRow(page, key), (row) => Boolean(row?.incoming), 20000);
  console.log(`PROBE ${engine} ${label} held under the open form: ${held.ok ? 'yes' : 'no'}`);
  return held.ok;
}

// Presses Cancel through `cancel`, then reads the row for six seconds with no nudge.
async function cancelAndWatch(page, engine, label, key, requests, cancel) {
  const before = requests.count;
  const started = Date.now();
  await cancel();
  const gone = await poll(() => metaRow(page, key), (row) => !row?.incoming, 6000, 150);
  const ms = Date.now() - started;
  if (!gone.ok) {
    console.log(`PROBE ${engine} ${label} STILL HELD 6 s after Cancel`);
  } else if (requests.count > before) {
    console.log(`PROBE ${engine} ${label} LANDED-BY-RUN ${ms} ms, ${requests.count - before} requests`);
  } else {
    console.log(`PROBE ${engine} ${label} LANDED ${ms} ms`);
  }
  const notice = await readNotice(page).catch(() => '');
  console.log(`PROBE ${engine} ${label} INFO sucrose ${JSON.stringify(await sucroseOnPage(page).catch(() => []))} notice ${JSON.stringify(notice)}`);
}

async function renameCase(engine, a, b, base, requests) {
  try {
    await openRecipe(b.page, base, PEN_RECIPE, PEN_VERSION);
    await b.page.getByRole('button', { name: 'Rename', exact: true }).click();
    const field = b.page.getByLabel('Recipe name', { exact: true });
    await field.waitFor({ state: 'visible', timeout: 10000 });
    await field.fill('Probe tsu rename words');
    await saveOverWithGrams(a.page, base, 71);
    await waitBar(a.page, 'Up to date', 20000);
    await nudge(b.page);
    if (!(await heldUnderForm(b.page, engine, 'rename', `versions:${PEN_VERSION}`))) {
      console.log(`PROBE ${engine} rename NOT HELD`);
      return;
    }
    await cancelAndWatch(b.page, engine, 'rename', `versions:${PEN_VERSION}`, requests, () =>
      b.page.locator('.notebook-recipe__form').getByRole('button', { name: 'Cancel', exact: true }).click(),
    );
  } catch (error) {
    console.log(`PROBE ${engine} rename NOT REACHED ${String(error.message ?? error).split('\n')[0]}`);
  }
}

// A makes a recipe through the app's own controls (16-first-copy-walk.mjs lines 408-416) and returns its ids.
async function makeRecipeOnA(a, base) {
  const page = a.page;
  await page.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('.shell', { timeout: 30000 });
  await page.getByRole('button', { name: 'New recipe', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Walk tsu edit cream');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForURL('**/notebook/new', { timeout: 10000 });
  await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
  await page.locator('button', { hasText: /^Heavy cream, 36% fat/ }).first().click();
  await page.getByLabel(/grams/).first().fill('500');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForFunction(() => !location.pathname.endsWith('/notebook/new'), null, { timeout: 15000 });
  const parts = new URL(page.url()).pathname.split('/').filter(Boolean);
  if (parts[0] !== 'notebook' || parts.length < 3) throw new Error(`unexpected address after Save: ${page.url()}`);
  return { recipeId: parts[1], versionId: parts[2] };
}

async function editCase(engine, a, b, base, requests) {
  try {
    const { recipeId, versionId } = await makeRecipeOnA(a, base);
    await waitBar(a.page, 'Up to date', 20000);
    await nudge(b.page);
    const there = await poll(
      () => readDb(b.page, ['versions']),
      (db) => (db.stores.versions ?? []).some((row) => row.id === versionId),
      20000,
    );
    if (!there.ok) throw new Error('the new version did not reach B');
    await b.page.goto(`${base}/notebook/${recipeId}/${versionId}/edit`, { waitUntil: 'load', timeout: 20000 });
    await b.page.getByRole('button', { name: 'Save', exact: true }).waitFor({ state: 'visible', timeout: 20000 });
    await a.page.goto(`${base}/notebook/${recipeId}/${versionId}/edit`, { waitUntil: 'load', timeout: 20000 });
    await a.page.getByRole('button', { name: 'Save', exact: true }).waitFor({ state: 'visible', timeout: 20000 });
    await a.page.getByLabel(/grams/).first().fill('510');
    await a.page.getByRole('button', { name: 'Save', exact: true }).click();
    await a.page.waitForFunction(() => !location.pathname.endsWith('/edit'), null, { timeout: 15000 });
    await waitBar(a.page, 'Up to date', 20000);
    await nudge(b.page);
    if (!(await heldUnderForm(b.page, engine, 'edit', `versions:${versionId}`))) {
      console.log(`PROBE ${engine} edit NOT HELD`);
      return;
    }
    await cancelAndWatch(b.page, engine, 'edit', `versions:${versionId}`, requests, () =>
      b.page.getByRole('button', { name: 'Cancel', exact: true }).first().click(),
    );
  } catch (error) {
    console.log(`PROBE ${engine} edit NOT REACHED ${String(error.message ?? error).split('\n')[0]}`);
  }
}

async function probeEngine(engine, launcher, launchOptions) {
  const port = await freePort();
  let entry = null;
  let browser = null;
  try {
    entry = await startEntry(`${engine}-tsu-probe`, DIST, port);
    browser = await launcher.launch(launchOptions);
    const { a, b, base } = await joinPair(browser, entry.base);
    const requests = { count: 0 };
    b.page.on('request', (request) => {
      if (isApi(request.url())) requests.count += 1;
    });
    await renameCase(engine, a, b, base, requests);
    await sleep(500);
    await editCase(engine, a, b, base, requests);
  } finally {
    await browser?.close().catch(() => {});
    if (entry) await stopEntry(entry).catch(() => {});
  }
}

try {
  for (const [engine, launcher, launchOptions] of ENGINES) {
    if (ONLY && ONLY !== engine) continue;
    await probeEngine(engine, launcher, launchOptions);
  }
  console.log('PROBE DONE');
  process.exit(0);
} catch (error) {
  console.log(`PROBE THREW ${String(error.message ?? error).split('\n')[0]}`);
  process.exit(1);
}
