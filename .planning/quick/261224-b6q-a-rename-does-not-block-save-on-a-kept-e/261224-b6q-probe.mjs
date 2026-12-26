// 261224-b6q: a rename does not block Save on a kept Edit (bug-rename-blocks-kept-edit). What needs a real browser and
// no more: the four recorded steps in one window, a rename in a second window while the Edit page is open, and one case
// that must stay refused. The rules are in the Vitest files.
//
// LOSS lines fail on a build of the unchanged source; KEEP lines pass on both.
// Usage from the repo root, PROBE_DIST an absolute path to a scratch build, never app/dist:
//   PROBE_DIST=<scratch build> node .planning/quick/261224-b6q-a-rename-does-not-block-save-on-a-kept-e/261224-b6q-probe.mjs
// Ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1). Playwright WebKit and the
// installed Chrome on the Mac; nothing here is device-verified.
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';

const DIST = process.env.PROBE_DIST;
if (!DIST || !path.isAbsolute(DIST) || path.resolve(DIST) === path.resolve('app/dist')) throw new Error('PROBE_DIST must be an absolute path to a scratch build');
const PAGE = '/notebook/r-probe/v-probe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
function check(ok, line, seen) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${line}${ok ? '' : ` | ${JSON.stringify(seen)}`}`);
}
const freePort = () => new Promise((resolve) => {
  const server = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

// Reads and writes the page's own database.
const db = (page, work, value) => page.evaluate(([kind, input]) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction(['recipes', 'versions', 'drafts'], 'readwrite');
    const out = {};
    if (kind === 'put') for (const [store, row] of input) tx.objectStore(store).put(row);
    else for (const [name, store, id] of [['recipe', 'recipes', 'r-probe'], ['version', 'versions', 'v-probe'], ['draft', 'drafts', 'v-probe'], ['model', 'versions', 'pineapple-v1']]) {
      const get = tx.objectStore(store).get(id);
      get.onsuccess = () => { out[name] = get.result ?? null; };
    }
    tx.oncomplete = () => { base.close(); resolve(out); };
    tx.onerror = () => reject(tx.error);
  };
}), [work, value]);

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const field = (page, label) => page.locator(`textarea[aria-label="${label}"]`).first();
const refusal = (page) => page.locator('.notebook-ceremony p.field-error').textContent({ timeout: 300 }).catch(() => null);
const goPage = async (page, base) => { await page.goto(base + PAGE, { waitUntil: 'load' }); await page.waitForSelector('.notebook-recipe__name'); };
async function rename(page, name, description) {
  await button(page, 'Rename').click();
  await field(page, 'Recipe name').fill(name);
  if (description !== undefined) await field(page, 'Recipe description').fill(description);
  await button(page, 'Save').click();
  await page.waitForFunction((want) => document.querySelector('.notebook-recipe__name')?.textContent === want, name);
}
async function edit(page, opener, versionName) {
  await button(page, opener).click();
  await field(page, 'Version name').waitFor();
  if (versionName) { await field(page, 'Version name').fill(versionName); await sleep(600); }
}
// Presses Save and waits for the version's page or a line under Save.
async function save(page, base) {
  await button(page, 'Save').click();
  for (let i = 0; i < 40 && page.url() !== base + PAGE && (await refusal(page)) === null; i += 1) await sleep(100);
  await sleep(300);
}
const saved = ({ recipe, version }) => [recipe.name, recipe.description, version.sheetTitle, version.versionLabel];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function run(engine, type, options, base) {
  const browser = await type.launch(options);
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 } });
    const page = await context.newPage();
    await page.goto(`${base}/notebook`, { waitUntil: 'load' });
    await sleep(1500);
    // A first version with no batch, made from a seeded one.
    const { model } = await db(page, 'read');
    const fresh = [
      ['recipes', { id: 'r-probe', name: 'Probe', description: 'First words.' }],
      ['versions', { ...model, id: 'v-probe', recipeId: 'r-probe', sheetCode: 'PRBE-2345', sheetTitle: 'Probe', sheetDescription: 'First words.', versionLabel: 'Version 1' }],
    ];
    await db(page, 'put', fresh);

    // The recorded steps.
    await goPage(page, base);
    await edit(page, 'Edit', 'Typed in Edit');
    await page.goBack();
    await page.waitForSelector('.notebook-recipe__name');
    await rename(page, 'Renamed', 'New words.');
    await edit(page, 'Resume editing');
    const shown = [await field(page, 'Recipe name').inputValue(), await field(page, 'Recipe description').inputValue(), await field(page, 'Version name').inputValue()];
    check(same(shown, ['Renamed', 'New words.', 'Typed in Edit']), `${engine} LOSS the edit comes back with its words and the new name and description`, shown);
    check((await refusal(page)) === null, `${engine} LOSS no refusal stands under Save`, await refusal(page));
    await save(page, base);
    let now = await db(page, 'read');
    check(same(saved(now), ['Renamed', 'New words.', 'Renamed', 'Typed in Edit']), `${engine} LOSS Save saves the edit and keeps the rename`, saved(now));
    check(now.draft === null, `${engine} LOSS no draft is left`, now.draft?.payload.versionLabel);

    // A rename in a second window while the Edit page is open.
    await db(page, 'put', fresh);
    await goPage(page, base);
    const other = await context.newPage();
    await goPage(other, base);
    if (now.draft) { await edit(page, 'Resume editing'); await button(page, 'Cancel').click(); await page.waitForSelector('.notebook-recipe__name'); }
    await edit(page, 'Edit', 'Typed beside it');
    // Rename is held in that window now (17.1): the new name is written straight to the store.
    await db(other, 'put', [['recipes', { ...fresh[0][1], name: 'Renamed there' }]]);
    await save(page, base);
    now = await db(page, 'read');
    check(same(saved(now), ['Renamed there', 'First words.', 'Renamed there', 'Typed beside it']), `${engine} LOSS a rename in a second window: Save saves the edit and keeps the rename`, [saved(now), await refusal(page)]);
    await other.close();

    // Saved over since, as a tab with no Web Locks can, and renamed: not opened, the draft kept.
    await db(page, 'put', fresh);
    await goPage(page, base);
    if (now.draft) { await edit(page, 'Resume editing'); await button(page, 'Cancel').click(); await page.waitForSelector('.notebook-recipe__name'); }
    await edit(page, 'Edit', 'Typed in Edit');
    await page.goBack();
    await page.waitForSelector('.notebook-recipe__name');
    await db(page, 'put', [['versions', { ...fresh[1][1], versionLabel: 'Saved over' }]]);
    await rename(page, 'Renamed');
    await goPage(page, base);
    // Since 261224-r76 the words are read on the version's page.
    await page.locator('.notebook-kept-draft').waitFor({ timeout: 3000 }).catch(() => {});
    const block = await page.locator('.notebook-kept-draft').textContent({ timeout: 300 }).catch(() => null);
    check(block?.includes('Edit draft no longer fits') && block.includes('Typed in Edit') && !(await button(page, 'Resume editing').count()), `${engine} KEEP a version saved over and renamed: the edit is not opened, its words are on the page`, block);
    now = await db(page, 'read');
    check(same(saved(now), ['Renamed', 'First words.', 'Probe', 'Saved over']) && now.draft?.payload.versionLabel === 'Typed in Edit', `${engine} KEEP nothing is written and the draft is kept`, [saved(now), now.draft?.payload.versionLabel]);
  } finally {
    await browser.close();
  }
}

const port = await freePort();
const server = spawn('app/node_modules/.bin/vite', ['preview', 'app', '--outDir', DIST, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const base = `http://127.0.0.1:${port}`;
try {
  for (let i = 0; i < 100 && !(await fetch(base).then((r) => r.ok, () => false)); i += 1) await sleep(100);
  for (const [engine, type, options] of [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]]) {
    try {
      await run(engine, type, options, base);
    } catch (error) {
      check(false, `${engine} the probe threw`, String(error?.message ?? error).slice(0, 400));
    }
  }
} finally {
  server.kill();
}
console.log(failed === 0 ? `PROBE PASS ${passed} checks` : `PROBE FAIL ${failed} lines, ${passed} passed`);
process.exit(failed === 0 ? 0 : 1);
