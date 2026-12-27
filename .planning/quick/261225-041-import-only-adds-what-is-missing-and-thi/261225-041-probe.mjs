// 261225-041: what needs a real browser for "Import only adds". The rules are in the Vitest files.
//
// Plan 01, Drafts in this browser on This device (board TR_Drafts): the list, its words, order, size and place beside
// the board, the ways to a draft and back, "Last typed", the phone, and a draft that holds back a change from a second
// device, ended in another window.
//
// Plan 02, Import only adds (board TR_Import): the refusal and "Before importing" beside the board, the way to a draft
// and back, the clear state and its real file chooser, the panel, a batch arriving on the page on screen, Import with
// no connection, the typed names that stay on their page, and the four steps of
// bug-kept-next-version-overwrites-newer-version.
//
// LOSS lines fail on a build of 15d1860a; KEEP lines pass on both.
// Usage from the repo root. PROBE_DIST is a scratch build made with SPRINKLES_CENTRAL=on and PROBE_PLAIN one made
// without it, both absolute, never app/dist:
//   PROBE_DIST=<scratch build> PROBE_PLAIN=<plain scratch build> WRANGLER=app/node_modules/.bin/wrangler [PROBE_SHOTS=<folder>] \
//     node .planning/quick/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs [--engine=webkit|chrome] [--only=scene,scene]
// Both engines run at once: the plain scenes together, each in a context of its own, then the two-device scenes on one
// local entry per engine. It ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
// Playwright WebKit and the installed Chrome on the Mac; nothing here is device-verified.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { blankCreateDraft, buildDraftRecord } from '../../../app/src/domain/draft.js';
import { fittingDraft } from '../../../app/tests/kept-drafts.js';
import { codeFromVersionId } from '../../../app/src/domain/sheetCode.js';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { goThisDevice, joinPair, nudge, offlineApi, openPen, poll, readBar, readBlock, readDb, renameRecipe, saveOverWithGrams, sleep, startEntry, stopEntry, freePort, waitBar } = walk;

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
    const request = kind === 'get' ? table.get(input) : kind === 'all' ? table.getAll() : kind === 'delete' ? table.delete(input) : table.put(input);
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
const list = (page, heading = TITLE) => page.evaluate((title) => {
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
    size: entries ? [box(entries).width, box(entries).height] : null,
    top: box(section).top + window.scrollY,
    sideways,
  };
}, heading);
const drawn = async (page, count, heading = TITLE) => (await poll(() => list(page, heading), (seen) => seen.rows.length === count, 6000, 100)).value;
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

  // 261226-tis: a name that is one long word breaks inside its row, at the phone's width and the wider ones.
  const olive = (await db(page, 'all', 'recipes')).find((recipe) => recipe.name === 'Olive Oil Ice Cream');
  await db(page, 'put', 'recipes', { ...olive, name: 'Unbroken'.repeat(16) });
  const widths = [];
  for (const width of [393, 1024, 1366]) {
    await page.setViewportSize({ width, height: width === 393 ? 852 : 1024 });
    await go(page, base, '/this-device');
    await drawn(page, 4);
    widths.push(await page.evaluate((at) => {
      const textRight = (element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().right;
      };
      const rows = [...document.querySelectorAll('li.sc-entry')];
      const past = rows.flatMap((row) => [...row.querySelectorAll('.sc-entry__what, .sc-body--quiet')].map((line) => Math.round(textRight(line) - row.getBoundingClientRect().right)));
      return { width: at, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, rows: rows.length, pastRow: Math.max(...past), long: rows.some((row) => row.textContent.includes('Unbroken'.repeat(16))) };
    }, width));
    await shot(page, `${engine}-${width}-long-word`);
  }
  check(widths.every((seen) => seen.rows === 4 && seen.long && seen.sideways <= 0 && seen.pastRow <= 0), `${engine} LOSS 393, 1024 and 1366: a ${'Unbroken'.length * 16} letter word stays inside its row, no sideways scroll`, widths);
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

  // 261226-tis: two rows under To look at, each cleared in the second window while this one has the focus on it. The
  // notes are put in the store as the sync leaves a record it cannot add.
  const names = ['Set aside probe one', 'Set aside probe two'];
  const createdAt = Date.now();
  for (const [index, name] of names.entries()) {
    const id = `probe-aside-${index}`;
    await db(b.page, 'put', 'syncNotes', { key: `setAside:recipes:${id}`, kind: 'setAside', tbl: 'recipes', id, problems: [], incoming: { rev: 1, seq: 1, body: { id, name } }, cleared: false, createdAt: createdAt - index * 1000 });
  }
  for (const page of [b.page, second]) {
    await go(page, base, '/this-device');
    await drawn(page, 2, 'To look at');
  }
  await b.page.evaluate(() => { window.__probeNoReload = true; });
  const clearElsewhere = async (left) => {
    const mine = b.page.getByRole('button', { name: 'Clear', exact: true }).first();
    const had = await mine.focus().then(() => mine.evaluate((button) => document.activeElement === button), () => false);
    await second.getByRole('button', { name: 'Clear', exact: true }).first().click();
    await drawn(b.page, left, 'To look at');
    await sleep(300);
    return b.page.evaluate((hadFocus) => ({
      had: hadFocus,
      rows: [...document.querySelectorAll('li.sc-entry .sc-entry__what')].map((what) => what.textContent),
      same: window.__probeNoReload === true,
      clear: document.activeElement?.textContent === 'Clear' && Boolean(document.activeElement.closest('li.sc-entry')),
      lead: document.activeElement?.classList.contains('sc-lead') ?? false,
      focus: document.activeElement?.outerHTML.slice(0, 120),
    }), had);
  };
  const one = await clearElsewhere(1);
  check(one.had && same(one.rows, [names[1]]) && one.same && one.clear, `${engine} LOSS a row cleared in another window hands the focus to the next row's Clear`, one);
  const none = await clearElsewhere(0);
  check(none.had && none.rows.length === 0 && none.same && none.lead, `${engine} LOSS the last row cleared in another window leaves the focus on the State block's heading`, none);
}

// ---- plan 02: Import only adds --------------------------------------------------------------------------------------

const BEFORE = 'Before importing';
const CLEAR = 'Nothing is in the way now.';
const STANDARD = '/notebook/standard-base/standard-base-v2';
const HELD_LINE = 'Save or cancel your changes before importing.';
const measures = (engine, key) => MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'][key];

// A step an earlier build cannot do is skipped, so that every line after it is still read and fails.
const tried = (work) => work.then(() => true, () => false);
const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const press = (page, name) => tried(button(page, name).click({ timeout: 2000 }));
const barImport = (page) => page.locator('.shell__tools').getByRole('button', { name: 'Import', exact: true });
const sectionImport = (page) => page.locator('.sc-section .sc-acts').getByRole('button', { name: 'Import', exact: true });
const fileOf = (content) => ({ name: 'probe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) });
const input = (page) => page.locator('input[type="file"].shell__file-input');

// A press on a control that may open the file chooser: the chooser, or null when none came.
async function pressForChooser(page, control, wait = 1500) {
  const opened = page.waitForEvent('filechooser', { timeout: wait }).catch(() => null);
  await tried(control.click({ timeout: 2000 }));
  return opened;
}
// The app's own Import of a file by a press: whether the chooser opened, the file handed to it when it did.
async function importBy(page, control, content) {
  const chooser = await pressForChooser(page, control);
  if (chooser) await chooser.setFiles(fileOf(content));
  await sleep(900);
  return chooser !== null;
}
// The app's own Export, read back.
async function exportOf(page) {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), button(page, 'Export').click()]);
  return JSON.parse(readFileSync(await download.path(), 'utf8'));
}
const onHeading = (page) => page.evaluate(() => (document.activeElement?.classList.contains('sc-h2') ? document.activeElement.textContent : document.activeElement?.outerHTML.slice(0, 80)));
const noticeOf = (page) => page.locator('.page-status').first().textContent({ timeout: 500 }).catch(() => '');
const panelOf = (page) => page.evaluate(() => {
  const panel = document.querySelector('.shell__import-errors');
  if (!panel) return null;
  const box = panel.getBoundingClientRect();
  return {
    role: panel.getAttribute('role'),
    words: [...panel.querySelectorAll('.shell__import-errors-head p')].map((p) => p.textContent),
    size: [box.width, box.height],
    top: box.top - document.querySelector('.shell__head').getBoundingClientRect().bottom,
    right: document.documentElement.clientWidth - box.right,
  };
});
const panelSays = async (page, title) => (await poll(() => panelOf(page), (seen) => seen?.words[0] === title, 6000, 100)).value;
const boardPanel = (engine, key, seen) => {
  const board = measures(engine, key);
  const [width, height] = board.panel.split(' by ').map(Number);
  return seen !== null && near(seen.size[0], width) && near(seen.size[1], height) && near(seen.top, parseFloat(board.panelTop)) && near(seen.right, parseFloat(board.panelRight));
};
const counted = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// A file that holds only recipes, versions and batches, as the board's panel counts them.
const recordsOnly = (file) => ({ ...file, library: [], machines: [], styles: [], scales: [], problems: [] });
// The export with one new recipe, version and batch added, and Coconut's version 2 changed.
function withAdditions(file, tag = 'probe') {
  const from = file.versions.find((version) => version.id === 'coconut-v2');
  const batch = file.batches.find((one) => one.versionId === 'coconut-v2');
  const version = { ...structuredClone(from), id: `${tag}-v`, recipeId: `${tag}-r`, parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: codeFromVersionId(`${tag}-v`) };
  return recordsOnly({
    ...file,
    recipes: [...file.recipes, { id: `${tag}-r`, name: 'Probe recipe', description: '' }],
    versions: [...file.versions.map((one) => (one.id === 'coconut-v2' ? { ...one, sheetTitle: 'From the file' } : one)), version],
    batches: [...file.batches, { ...structuredClone(batch), id: `${tag}-b`, versionId: version.id }],
  });
}

async function refusedScene(engine, context, base) {
  const page = await context.newPage();
  await go(page, base, '/notebook');
  await typePlan(page, base);
  const { tasting } = await otherDrafts(page);
  await db(page, 'delete', 'drafts', 'olive-oil-ice-cream-v1');
  await go(page, base, '/notebook');
  const chooser = await pressForChooser(page, barImport(page));
  const seen = await drawn(page, 3, BEFORE);
  await sleep(300);
  await shot(page, `${engine}-1366-before`);
  const rows = seen.rows.map((row) => row.what);
  check(chooser === null && where(page) === '/this-device', `${engine} LOSS Import with drafts kept opens no file chooser and goes to This device`, [chooser !== null, where(page), tasting]);
  check((await onHeading(page)) === BEFORE, `${engine} LOSS the focus is on "${BEFORE}"`, await onHeading(page));
  check(
    same(rows, ['Coconut, version 2', 'Brown butter', 'Pineapple, version 1']) &&
      /^Next version draft kept\. Last typed \d\d:\d\d\. Save or cancel it\.$/.test(seen.rows[0]?.line) &&
      /Save or cancel it\.$/.test(seen.rows[1]?.line) &&
      /^Batch draft no longer fits\. Last typed 20 Dec\. Discard it\.$/.test(seen.rows[2]?.line),
    `${engine} LOSS each row says what to do`,
    seen.rows,
  );
  // The board's list without its last row, which is the changes not sent: a row is a third of the step from one to four.
  const all = boardSize(engine, 'ia1');
  const expected = [all[0], all[1] - (all[1] - boardSize(engine, 'iq1')[1]) / 3];
  check(seen.size !== null && near(seen.size[0], expected[0]) && near(seen.size[1], expected[1]) && seen.sideways <= 0, `${engine} LOSS 1366: the three rows are ${expected.join(' by ')}, as the board's list without its last row`, seen.size);
  const clicked = await tried(page.locator('.sc-entry').first().getByRole('link', { name: 'Go to draft', exact: true }).click({ timeout: 2000 }));
  const opened = clicked && (await tried(page.locator(WHY).first().waitFor({ timeout: 6000 })));
  const cancelled = opened && (await press(page, 'Cancel'));
  await poll(() => draftOf(page), (row) => row === null, 4000, 100);
  if (cancelled) await page.goBack();
  const back = await drawn(page, 2, BEFORE);
  check(cancelled && back.rows.length === 2 && where(page) === '/this-device', `${engine} LOSS Go to draft, Cancel, Back: the list again, one row fewer`, [clicked, opened, back.rows]);
}

// The bug: a Next version kept while an Import changes the version it was typed on, then saved over the newer one.
async function bugScene(engine, context, base) {
  const a = await context.newPage();
  const b = await context.newPage();
  await go(a, base, STANDARD);
  const gramsOf = (version) => version.rows.find((row) => row.ingredient.name === 'Sucrose')?.portions[0].grams;
  const stored = () => db(a, 'get', 'versions', 'standard-base-v2');
  const before = await stored();
  await openPen(a, base);
  await a.getByLabel('Version name', { exact: true }).fill('Sweeter');
  await a.locator(WHY).first().fill('A touch more sucrose.');
  await a.getByLabel('Sucrose, grams', { exact: true }).fill('61');
  await sleep(700);
  await go(a, base, '/privacy');
  await go(b, base, '/');
  const file = await exportOf(b);
  const other = structuredClone(file);
  other.versions.find((version) => version.id === 'standard-base-v2').rows.find((row) => row.ingredient.name === 'Sucrose').portions[0].grams = 88;

  const chose = await importBy(b, barImport(b), other);
  const listed = await poll(() => where(b), (at) => at === '/this-device', 3000, 100);
  check(!chose && listed.ok && same(await stored(), before), `${engine} LOSS bug (b) Import by the button, a draft kept in the other window: the list opens and the version is as before`, [chose, where(b), gramsOf(await stored())]);
  await go(b, base, '/');
  await input(b).setInputFiles(fileOf(other));
  const refused = await poll(() => where(b), (at) => at === '/this-device', 4000, 100);
  await sleep(600);
  check(refused.ok && same(await stored(), before), `${engine} LOSS bug (b) the file handed to the input past the button: the store refuses, the list opens and the version is as before`, [where(b), gramsOf(await stored())]);

  await a.bringToFront();
  await go(a, base, STANDARD);
  const why = await a.locator(WHY).first().inputValue({ timeout: 6000 }).catch(() => null);
  await press(a, 'Save over this version');
  await sleep(1200);
  const saved = await stored();
  const said = await a.locator('.notebook-ceremony').first().textContent({ timeout: 500 }).catch(() => '');
  check(why === 'A touch more sucrose.' && String(gramsOf(saved)) === '61' && !said.includes('This version has changed'), `${engine} LOSS bug (c) Save over this version writes over the very version it was typed on`, [why, gramsOf(before), gramsOf(saved), said.slice(0, 120)]);

  await go(b, base, '/');
  const chooses = await importBy(b, barImport(b), other);
  const panel = await panelSays(b, 'Nothing to add');
  check(chooses && panel?.words[0] === 'Nothing to add' && same(await stored(), saved), `${engine} LOSS bug (d) with no draft kept the Import says "Nothing to add" and the version is unchanged`, [chooses, panel?.words, gramsOf(await stored())]);
}

async function namesScene(engine, context, base) {
  const page = await context.newPage();
  const stays = async (at, field, line) => {
    const chooser = await pressForChooser(page, barImport(page));
    await sleep(400);
    const seen = [chooser !== null, where(page), await noticeOf(page), await page.locator(field).first().inputValue({ timeout: 1000 }).catch(() => null)];
    check(same(seen, [false, at, HELD_LINE, 'Typed name']), line, seen);
  };
  await go(page, base, STANDARD);
  await press(page, 'Rename');
  await page.locator('textarea[aria-label="Recipe name"]').first().fill('Typed name');
  await stays(STANDARD, 'textarea[aria-label="Recipe name"]', `${engine} LOSS a name typed in Rename: Import stays with its line and the words`);
  await go(page, base, '/notebook');
  await press(page, 'New recipe');
  const name = '.shell__main textarea, .shell__main input[type="text"]';
  await page.locator(name).first().fill('Typed name');
  await stays('/notebook', name, `${engine} LOSS a name typed in New recipe: the same`);
  await go(page, base, STANDARD);
  await press(page, 'Next version');
  await page.locator(WHY).first().waitFor({ timeout: 6000 });
  const chooser = await pressForChooser(page, barImport(page), 3000);
  await sleep(400);
  check(chooser !== null && where(page) === STANDARD && (await page.locator(WHY).count()) > 0, `${engine} LOSS an untouched Next version form is not in the way: the chooser opens and the form stands`, [chooser !== null, where(page), await noticeOf(page)]);
}

// The clear state, the panel, a batch arriving on the page on screen, and Import with no connection.
async function clearScene(engine, browser, base) {
  const { a, b } = await joinPair(browser, base);
  const page = a.page;
  await typePlan(page, base);
  await goThisDevice(page);
  await drawn(page, 1);
  await pressForChooser(page, barImport(page), 800);
  await drawn(page, 1, BEFORE);
  await tried(page.locator('.shell__rail a[href="/notebook"], .shell__tabs a[href="/notebook"]').first().click({ timeout: 2000 }));
  if (where(page) !== '/notebook') await go(page, base, '/notebook');
  await sleep(500);
  await goThisDevice(page);
  const everyday = await drawn(page, 1);
  check(same(everyday.headings, [TITLE]), `${engine} LOSS the bar's Notebook and back by the bar: "${TITLE}" again`, everyday.headings);
  await pressForChooser(page, barImport(page), 800);
  const listed = await drawn(page, 1, BEFORE);

  const second = await a.context.newPage();
  await second.goto(`${base}${VERSION}`, { waitUntil: 'load', timeout: 20000 });
  await second.locator(WHY).waitFor({ state: 'visible', timeout: 10000 });
  await page.evaluate(() => { window.__probeNoReload = true; });
  await second.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  await tried(sectionImport(page).waitFor({ timeout: 8000 }));
  await second.close();
  const clear = await page.evaluate(([title]) => {
    const section = [...document.querySelectorAll('.sc-section')].find((el) => el.querySelector(':scope > .sc-h2')?.textContent === title);
    const button = section?.querySelector('.sc-acts button');
    const box = (el) => (el ? [el.getBoundingClientRect().width, el.getBoundingClientRect().height] : null);
    return { same: window.__probeNoReload === true, words: section?.querySelector('.sc-body')?.textContent ?? null, button: button?.textContent ?? null, size: box(section), buttonSize: box(button) };
  }, [BEFORE]);
  await shot(page, `${engine}-1366-clear`);
  check(listed.rows.length === 1 && clear.same && clear.words === CLEAR && clear.button === 'Import', `${engine} LOSS the last draft discarded in another window: "${CLEAR}" with Import, no reload`, [listed.rows.length, clear]);
  const board = measures(engine, 'ib1');
  const height = Number(board.sect.split(' by ')[1]);
  const acts = board.sectBtn.split(' by ').map(Number);
  check(clear.size !== null && near(clear.size[1], height) && clear.buttonSize && near(clear.buttonSize[0], acts[0]) && near(clear.buttonSize[1], acts[1]), `${engine} LOSS 1366: the section is ${height} tall and its button ${board.sectBtn}, as the board's`, [clear.size, clear.buttonSize]);

  await waitBar(page, 'Up to date', 20000);
  const file = await exportOf(page);
  const added = withAdditions(file);
  const changedBefore = await db(page, 'get', 'versions', 'coconut-v2');
  const already = `Already here, not changed: ${counted(file.recipes.length, 'recipe')}, ${counted(file.versions.length, 'version')}, ${counted(file.batches.length, 'batch', 'batches')}`;
  const chose = await importBy(page, sectionImport(page), added);
  const panel = await panelSays(page, 'File imported');
  await shot(page, `${engine}-1366-imported`);
  check(chose, `${engine} LOSS Import there opens the file chooser`, chose);
  check(panel?.role === 'status' && same(panel.words, ['File imported', 'Added: 1 recipe, 1 version, 1 batch', already]) && boardPanel(engine, 'ic1', panel), `${engine} LOSS the panel says what was added and what was here, placed and sized as the board's`, panel);
  check(same(await db(page, 'get', 'versions', 'coconut-v2'), changedBefore) && (await db(page, 'get', 'versions', 'probe-v')) !== null, `${engine} LOSS the version the file has changed is equal to what it was`, (await db(page, 'get', 'versions', 'coconut-v2'))?.sheetTitle);

  await waitBar(page, 'Up to date', 30000);
  await go(page, base, '/notebook');
  await importBy(page, barImport(page), added);
  const nothing = await panelSays(page, 'Nothing to add');
  await shot(page, `${engine}-1366-nothing`);
  // Two lines are no taller than Close, which the board draws at its touch size, 44; a mouse pointer draws it shorter.
  const close = await page.locator('.shell__import-errors button').evaluate((el) => el.getBoundingClientRect().height, null, { timeout: 2000 }).catch(() => 0);
  const drawnAt = nothing && { ...nothing, size: [nothing.size[0], nothing.size[1] + 44 - close] };
  check(same(nothing?.words, ['Nothing to add', 'Everything in this file is already here.']) && boardPanel(engine, 'ic2', drawnAt), `${engine} LOSS the same file again: "Nothing to add", as the board's`, [nothing, close]);
  await tried(page.locator('.shell__import-errors button').focus({ timeout: 2000 }));
  await page.keyboard.press('Escape');
  await sleep(300);
  const focus = await page.evaluate(() => document.activeElement?.textContent?.trim());
  check(nothing !== null && (await panelOf(page)) === null && focus === 'Import', `${engine} LOSS Escape closes it and the focus is on Import`, [await panelOf(page), focus]);

  await go(page, base, VERSION);
  const model = file.batches.find((one) => one.versionId === 'coconut-v2');
  const one = recordsOnly({ ...file, batches: [...file.batches, { ...structuredClone(model), id: 'probe-b2', versionId: 'coconut-v2', churn: { ...model.churn, churnDate: '2026-07-14' } }] });
  await page.evaluate(() => { window.__probeNoReload = true; });
  const had = await page.locator('main').textContent();
  await importBy(page, barImport(page), one);
  const arrived = await panelSays(page, 'File imported');
  const shows = await poll(() => page.locator('main').textContent(), (text) => text.includes('14 Jul'), 8000, 200);
  const stayed = await page.evaluate(() => window.__probeNoReload === true);
  check(arrived?.words[1] === 'Added: 1 batch' && !had.includes('14 Jul') && shows.ok && stayed, `${engine} LOSS a new batch for the version on screen shows on the page with no reload`, [arrived?.words, shows.ok, stayed]);

  await waitBar(page, 'Up to date', 30000);
  await go(page, base, VERSION);
  const offline = await offlineApi(a.context);
  await offline.on();
  await renameRecipe(page, 'Coconut, offline');
  await poll(() => readBar(page), (status) => status?.words.startsWith('Offline'), 15000, 200);
  await sleep(1500);
  await pressForChooser(page, barImport(page), 800);
  const waiting = await drawn(page, 1, BEFORE);
  check(waiting.rows[0]?.what === '1 change' && waiting.rows[0]?.line === 'Not sent yet. It sends when the connection returns.', `${engine} LOSS offline with a change waiting, Import lists it with the offline words`, waiting.rows);
  await offline.off();
  const left = await tried(sectionImport(page).waitFor({ timeout: 20000 }));
  check(left, `${engine} LOSS the connection returns and the row leaves by itself`, await list(page, BEFORE));
  await offline.on();
  await sleep(500);
  const more = withAdditions(await exportOf(page), 'offline');
  await importBy(page, sectionImport(page), more);
  const off = await panelSays(page, 'File imported');
  const held = (await db(page, 'get', 'recipes', 'offline-r')) !== null;
  await offline.off();
  const reached = await poll(async () => {
    await nudge(b.page);
    await sleep(500);
    return db(b.page, 'get', 'versions', 'offline-v');
  }, (version) => version !== null, 30000, 1000);
  check(off !== null && held && reached.ok, `${engine} LOSS a record added with no connection reaches the second device when it is back`, [off?.words, held, reached.ok]);
  await a.context.close();
  await b.context.close();
}

async function plainScenes(engine, browser, base, errors) {
  await Promise.all([['list', listScene, DESK], ['time', timeScene, DESK], ['phone', phoneScene, HAND], ['refused', refusedScene, DESK], ['bug', bugScene, DESK], ['names', namesScene, DESK]].filter(([name]) => wanted(name)).map(async ([name, scene, device]) => {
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
    for (const [name, scene] of [['held', heldScene], ['clear', clearScene]].filter(([part]) => wanted(part))) {
      entry ??= await startEntry(`041-${engine}`, DIST, await freePort());
      try {
        await scene(engine, browser, entry.base);
      } catch (error) {
        check(false, `${engine} the probe threw in ${name}`, String(error?.message ?? error).slice(0, 400));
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
