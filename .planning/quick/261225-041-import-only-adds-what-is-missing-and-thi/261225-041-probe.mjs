// 261225-041: what needs a real browser for "Import only adds". The rules are in the Vitest files.
//
// Plan 01, Drafts in this browser on This device (board TR_Drafts): the list, its words, order, size and place beside
// the board, the ways to a draft and back, "Last typed", the phone, and a draft that holds back a change from a second
// device, ended in another window.
//
// LOSS lines fail on a build of 15d1860a; KEEP lines pass on both.
// Usage from the repo root. PROBE_DIST is a scratch build made with SPRINKLES_CENTRAL=on and PROBE_PLAIN one made
// without it, both absolute, never app/dist:
//   PROBE_DIST=<scratch build> PROBE_PLAIN=<plain scratch build> WRANGLER=app/node_modules/.bin/wrangler [PROBE_SHOTS=<folder>] \
//     node .planning/quick/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs [--engine=webkit|chrome] [--only=scene,scene]
// Both engines run at once: the plain scenes together, each in a context of its own, then the two-device scene on one
// local entry per engine. It ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
// Playwright WebKit and the installed Chrome on the Mac; nothing here is device-verified.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { blankCreateDraft, buildDraftRecord } from '../../../app/src/domain/draft.js';
import { fittingDraft } from '../../../app/tests/kept-drafts.js';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { goThisDevice, joinPair, nudge, openPen, poll, readBar, readBlock, readDb, saveOverWithGrams, sleep, startEntry, stopEntry, freePort, waitBar } = walk;

const absolute = (name) => {
  const dir = process.env[name];
  if (!dir || !path.isAbsolute(dir) || path.resolve(dir) === path.resolve('app/dist')) throw new Error(`${name} must be an absolute path to a scratch build`);
  return dir;
};
const DIST = absolute('PROBE_DIST');
const PLAIN = absolute('PROBE_PLAIN');
const SHOTS = process.env.PROBE_SHOTS ?? null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const MEASURES = JSON.parse(readFileSync('.planning/canvas-generators/threerules-measure.json', 'utf8'));

const args = process.argv.slice(2);
const ONLY = args.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const PARTS = args.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',') ?? null;
const wanted = (name) => !PARTS || PARTS.includes(name);
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].filter(([name]) => !ONLY || ONLY === name);

const TITLE = 'Drafts in this browser';
const VERSION = '/notebook/coconut/coconut-v2';
const WHY = 'textarea[aria-label="Why"]';
const NOTE = 'textarea[aria-label="How did it turn out?"]';
const DESK = { viewport: { width: 1366, height: 1024 }, hasTouch: true };
const HAND = { viewport: { width: 393, height: 852 }, hasTouch: true };

let passed = 0;
let failed = 0;
function check(ok, line, seen) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${line}${ok ? '' : ` | ${JSON.stringify(seen)?.slice(0, 600)}`}`);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Reads and writes the page's own database.
const db = (page, op, store, value) => page.evaluate(([kind, name, input]) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction(name, kind === 'get' || kind === 'all' ? 'readonly' : 'readwrite');
    const table = tx.objectStore(name);
    const request = kind === 'get' ? table.get(input) : kind === 'all' ? table.getAll() : table.put(input);
    tx.oncomplete = () => { base.close(); resolve(request.result ?? null); };
    tx.onerror = () => reject(tx.error);
  };
}), [op, store, value]);
const go = async (page, base, to) => {
  await page.goto(base + to, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('h1, .notebook-recipe__name, textarea', { timeout: 20000 });
  await sleep(600);
};
const where = (page) => new URL(page.url()).pathname;
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };

// The section as the page draws it: its rows, and its size and place as the board measures them.
const list = (page) => page.evaluate((title) => {
  const headings = [...document.querySelectorAll('.sc-h2')].map((h) => h.textContent);
  const section = [...document.querySelectorAll('.sc-section')].find((el) => el.querySelector(':scope > .sc-h2')?.textContent === title);
  const sideways = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (!section) return { headings, rows: [], size: null, top: null, sideways };
  const box = (el) => el.getBoundingClientRect();
  const entries = section.querySelector('.sc-entries');
  return {
    headings,
    rows: [...section.querySelectorAll('li.sc-entry')].map((li) => ({
      what: li.querySelector('.sc-entry__what')?.textContent,
      line: li.querySelector('.sc-body--quiet')?.textContent,
      link: li.querySelector('a')?.getAttribute('href') ?? null,
    })),
    size: [box(entries).width, box(entries).height],
    top: box(section).top + window.scrollY,
    sideways,
  };
}, TITLE);
const drawn = async (page, count) => (await poll(() => list(page), (seen) => seen.rows.length === count, 6000, 100)).value;
// The board's "640 by 281" and "306.8px".
const boardSize = (engine, key) => MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'][key].sect.split(' by ').map(Number);
const boardTop = (engine, key) => parseFloat(MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'][key].sectY);
const near = (a, b) => Math.abs(a - b) <= 1;
const sized = (seen, engine, key) => seen.size !== null && near(seen.size[0], boardSize(engine, key)[0]) && near(seen.size[1], boardSize(engine, key)[1]);

const day = (n) => new Date(2026, 11, n, 12, 0).toISOString();
const draftOf = (page, id = 'coconut-v2') => db(page, 'get', 'drafts', id);

// A Next version typed by hand on Coconut, version 2, then left.
async function typePlan(page, base, words = 'Less sucrose, to try a softer scoop.') {
  await go(page, base, VERSION);
  await page.getByRole('button', { name: 'Next version', exact: true }).first().click();
  await page.locator(WHY).first().fill(words);
  await poll(() => draftOf(page), Boolean, 4000, 50);
  await go(page, base, '/privacy');
  return words;
}
// The board's other three: a new recipe, a tasting on an olive oil batch and a batch draft whose batch is gone.
async function otherDrafts(page) {
  // The seeded olive oil batch, dated and named as the board's row, so its height can be compared.
  const seeded = (await db(page, 'all', 'batches')).find((batch) => batch.versionId === 'olive-oil-ice-cream-v1');
  const olive = { ...seeded, churn: { ...seeded.churn, churnDate: '2026-05-03' } };
  const oliveVersion = await db(page, 'get', 'versions', olive.versionId);
  await db(page, 'put', 'batches', olive);
  await db(page, 'put', 'recipes', { ...(await db(page, 'get', 'recipes', oliveVersion.recipeId)), name: 'Olive Oil Ice Cream' });
  const pineapple = await db(page, 'get', 'versions', 'pineapple-v1');
  const tasting = fittingDraft('amend', oliveVersion, olive);
  await db(page, 'put', 'drafts', buildDraftRecord({ versionId: 'v-made', kind: 'create', payload: blankCreateDraft({ recipeId: 'r-made', versionId: 'v-made', name: 'Brown butter' }), now: day(22) }));
  await db(page, 'put', 'drafts', { ...tasting, payload: { ...tasting.payload, tastingOpen: true, note: 'Peppery, and soft enough.' }, amendOpener: 'record-a-tasting', updatedAt: day(21) });
  await db(page, 'put', 'drafts', { ...fittingDraft('amend', pineapple, { ...olive, id: 'gone', versionId: pineapple.id }), updatedAt: day(20) });
  return { tasting: `/notebook/${oliveVersion.recipeId}/${oliveVersion.id}/batch/${olive.id}` };
}
const WHAT = ['Coconut, version 2', 'Brown butter', 'Batch 3 May, Olive Oil Ice Cream', 'Pineapple, version 1'];
const LINES = [/^Next version draft kept\. Last typed \d\d:\d\d\.$/, /^New recipe draft kept\. Last typed 22 Dec\.$/, /^Tasting draft kept\. Last typed 21 Dec\.$/, /^Batch draft no longer fits\. Last typed 20 Dec\.$/];
const words = (seen, narrow = false) =>
  same(seen.rows.map((row) => row.what), WHAT) &&
  seen.rows.every((row, i) => (narrow && i < 2 ? new RegExp(`${LINES[i].source.slice(0, -1)} Finish it in a wider window\\.$`) : LINES[i]).test(row.line));

async function listScene(engine, context, base) {
  const page = await context.newPage();
  await go(page, base, '/notebook');
  const typed = await typePlan(page, base);
  const { tasting } = await otherDrafts(page);
  await go(page, base, '/this-device');
  const seen = await drawn(page, 4);
  await shot(page, `${engine}-1366-list`);
  check(words(seen), `${engine} LOSS 1366: the four drafts, newest first and then the one that no longer fits, with the board's words`, seen.rows);
  check(same(seen.headings, [TITLE]), `${engine} LOSS the section is "${TITLE}"`, seen.headings);
  check(sized(seen, engine, 'ta1') && seen.sideways <= 0, `${engine} LOSS 1366: the list is ${boardSize(engine, 'ta1').join(' by ')} as the board's, nothing past the window`, [seen.size, seen.sideways]);
  const links = [VERSION, '/notebook/new', tasting, '/notebook/pineapple/pineapple-v1'];
  check(same(seen.rows.map((row) => row.link), links), `${engine} LOSS each Go to draft points at its page`, seen.rows.map((row) => row.link));

  const read = [
    () => page.locator(WHY).first().inputValue({ timeout: 4000 }).then((value) => value === typed),
    () => page.evaluate(() => [...document.querySelectorAll('input, textarea')].some((field) => field.value === 'Brown butter')),
    () => page.locator(NOTE).first().inputValue({ timeout: 4000 }).then((value) => value === 'Peppery, and soft enough.'),
    () => page.locator('.notebook-kept-draft').isVisible(),
  ];
  for (let i = 0; i < 4; i += 1) {
    const clicked = await page.locator('.sc-entry').nth(i).getByRole('link', { name: 'Go to draft', exact: true }).click({ timeout: 2000 }).then(() => true, () => false);
    await sleep(900);
    const there = [clicked, where(page), clicked && (await read[i]().catch(() => false))];
    check(same(there, [true, links[i], true]), `${engine} LOSS Go to draft ${i + 1} (${WHAT[i]}) lands on its page with the words there`, there);
    if (clicked) await page.goBack();
    else await go(page, base, '/this-device');
    await page.waitForSelector('h1');
    const back = await drawn(page, 4);
    check(where(page) === '/this-device' && back.rows.length === 4, `${engine} LOSS Back from ${WHAT[i]} returns to the list`, [where(page), back.rows.length]);
  }
  const after = await drawn(page, 4);
  check(words(after) && same(after.rows.map((row) => row.line), seen.rows.map((row) => row.line)), `${engine} LOSS after all four were opened and left, every row reads as before`, after.rows);
}

async function timeScene(engine, context, base) {
  const page = await context.newPage();
  await go(page, base, '/notebook');
  await typePlan(page, base);
  const stored = (await draftOf(page))?.updatedAt;
  await sleep(1100);
  const open = async () => {
    await go(page, base, '/this-device');
    const link = page.getByRole('link', { name: 'Go to draft', exact: true }).first();
    if ((await drawn(page, 1)).rows.length === 1) await link.click();
    else await go(page, base, VERSION);
    await page.locator(WHY).first().waitFor({ timeout: 6000 });
    await sleep(700);
  };
  await open();
  await go(page, base, '/this-device');
  await sleep(500);
  const left = (await draftOf(page))?.updatedAt;
  check(typeof stored === 'string' && left === stored, `${engine} LOSS a kept draft opened again from the list and left keeps its "Last typed"`, [stored, left]);
  await open();
  await page.locator(WHY).first().press('End');
  await page.locator(WHY).first().pressSequentially('!');
  await sleep(700);
  const typed = (await draftOf(page))?.updatedAt;
  check(typeof typed === 'string' && typed > left, `${engine} KEEP a typed letter moves it`, [left, typed]);
}

async function phoneScene(engine, context, base) {
  const page = await context.newPage();
  await page.setViewportSize(DESK.viewport);
  await go(page, base, '/notebook');
  await typePlan(page, base);
  const { tasting } = await otherDrafts(page);
  await page.setViewportSize(HAND.viewport);
  await go(page, base, '/this-device');
  const seen = await drawn(page, 4);
  await shot(page, `${engine}-393-list`);
  check(words(seen, true), `${engine} LOSS 393: the same four rows, the two the phone cannot open ending in "Finish it in a wider window."`, seen.rows);
  check(sized(seen, engine, 'tn1') && seen.sideways <= 0, `${engine} LOSS 393: the list is ${boardSize(engine, 'tn1').join(' by ')} as the board's, no sideways scroll`, [seen.size, seen.sideways]);
  check(same(seen.rows.map((row) => row.link), [null, null, tasting, '/notebook/pineapple/pineapple-v1']), `${engine} LOSS 393: no link on Next version and New recipe, links on the rest`, seen.rows.map((row) => row.link));
  const tapped = await page.locator('.sc-entry').nth(2).getByRole('link').tap({ timeout: 2000 }).then(() => true, () => false);
  await sleep(1000);
  check(tapped && where(page) === tasting, `${engine} LOSS 393: the Tasting link opens its batch by tap`, [tapped, where(page)]);
}

// A draft that holds back a change from a second device, and Cancel of it in another window.
async function heldScene(engine, browser, base) {
  const { a, b } = await joinPair(browser, base);
  await openPen(b.page, base);
  await b.page.locator(WHY).click();
  await b.page.keyboard.type('Probe words.');
  await sleep(700);
  await b.page.locator('.shell__brand a').click();
  await poll(() => where(b.page), (at) => at === '/', 10000, 100);
  await saveOverWithGrams(a.page, base, 75);
  await waitBar(a.page, 'Up to date', 20000);
  await nudge(b.page);
  const bar = await waitBar(b.page, '1 change not shown', 20000);
  check(bar.ok && bar.value.state === 'waiting', `${engine} KEEP the bar reads "1 change not shown"`, bar.value);
  await goThisDevice(b.page);
  const block = await poll(() => readBlock(b.page), (seen) => seen?.lead === '1 change not shown', 8000);
  check(block.ok, `${engine} KEEP the State block's heading reads "1 change not shown"`, block.value);
  const seen = await drawn(b.page, 1);
  await shot(b.page, `${engine}-1366-held`);
  check(block.value?.detail === 'Nothing is lost. It waits until you save or cancel your draft.', `${engine} LOSS the line under it`, block.value?.detail);
  const row = seen.rows[0];
  check(
    seen.rows.length === 1 && row.what === 'Standard Base, version 2' && /^Next version draft kept\. Last typed \d\d:\d\d\. A change from another device waits for it\.$/.test(row.line) && row.link === '/notebook/standard-base/standard-base-v2',
    `${engine} LOSS one row says both, with its link`,
    seen.rows,
  );
  check(same(seen.headings, [TITLE]), `${engine} LOSS there is no "Not shown yet"`, seen.headings);
  check(sized(seen, engine, 'tc1') && near(seen.top, boardTop(engine, 'tc1')), `${engine} LOSS 1366: ${boardSize(engine, 'tc1').join(' by ')} and ${boardTop(engine, 'tc1')} down, as the board's`, seen);

  const second = await b.context.newPage();
  await second.goto(`${base}/notebook/standard-base/standard-base-v2`, { waitUntil: 'load', timeout: 20000 });
  await second.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
  // The page opens the kept draft by itself.
  await second.locator(WHY).waitFor({ state: 'visible', timeout: 10000 });
  const link = b.page.getByRole('link', { name: 'Go to draft', exact: true });
  const focused = (await link.count()) > 0 && (await link.first().focus().then(() => true, () => false));
  await b.page.evaluate(() => { window.__probeNoReload = true; });
  await second.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  const gone = await poll(() => list(b.page), (now) => now.rows.length === 0, 8000, 100);
  const after = await b.page.evaluate(() => ({ same: window.__probeNoReload === true, lead: document.activeElement?.classList.contains('sc-lead') ?? false, focus: document.activeElement?.outerHTML.slice(0, 120) }));
  check(seen.rows.length === 1 && focused && gone.ok && after.same, `${engine} LOSS Cancel in another window takes the row away with no reload`, [focused, gone.value, after]);
  check(focused && after.lead, `${engine} LOSS the section went with it, so the focus is on the State block's heading`, after);
  const rest = await poll(async () => [await readBar(b.page), (await list(b.page)).headings, ((await readDb(b.page, ['drafts'])).stores.drafts ?? []).length], ([status, headings, drafts]) => status?.words === 'Up to date' && headings.length === 0 && drafts === 0, 20000, 200);
  check(rest.ok, `${engine} KEEP then the bar reads "Up to date" and nothing is listed`, rest.value);
}

async function plainScenes(engine, browser, base, errors) {
  await Promise.all([['list', listScene, DESK], ['time', timeScene, DESK], ['phone', phoneScene, HAND]].filter(([name]) => wanted(name)).map(async ([name, scene, device]) => {
    const context = await browser.newContext(device);
    context.on('weberror', (event) => errors.push(String(event.error())));
    try {
      await scene(engine, context, base);
    } catch (error) {
      check(false, `${engine} the probe threw in ${name}`, String(error?.message ?? error).slice(0, 400));
    } finally {
      await context.close();
    }
  }));
}

async function run(engine, type, options, plain) {
  const browser = await type.launch(options);
  const errors = [];
  let entry = null;
  try {
    await plainScenes(engine, browser, plain, errors);
    if (wanted('held')) {
      entry = await startEntry(`041-${engine}`, DIST, await freePort());
      try {
        await heldScene(engine, browser, entry.base);
      } catch (error) {
        check(false, `${engine} the probe threw in held`, String(error?.message ?? error).slice(0, 400));
      }
    }
    check(errors.length === 0, `${engine} KEEP no page error`, errors);
  } finally {
    await browser.close();
    if (entry) await stopEntry(entry);
  }
}

const port = await freePort();
const server = spawn('app/node_modules/.bin/vite', ['preview', 'app', '--outDir', PLAIN, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const plain = `http://127.0.0.1:${port}`;
try {
  for (let i = 0; i < 100 && !(await fetch(plain).then((r) => r.ok, () => false)); i += 1) await sleep(100);
  await Promise.all(ENGINES.map(([engine, type, options]) =>
    run(engine, type, options, plain).catch((error) => check(false, `${engine} the probe threw`, String(error?.message ?? error).slice(0, 400))),
  ));
} finally {
  server.kill();
}
console.log(failed === 0 ? `PROBE PASS ${passed} checks` : `PROBE FAIL ${failed} lines, ${passed} passed`);
process.exit(failed === 0 ? 0 : 1);
