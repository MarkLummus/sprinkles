// 261224-gjd: the app never deletes a kept draft (TR_Draft). What needs a real browser and no more: the block beside
// the board's measures, focus by keyboard and touch, two windows (one adding through the app's own Export and Import),
// and reloads.
// The rules are in the Vitest files.
//
// LOSS lines fail on a build of the commit before this quick; KEEP lines pass on both.
// Usage from the repo root, PROBE_DIST an absolute path to a scratch build, never app/dist:
//   PROBE_DIST=<scratch build> [PROBE_SHOTS=<folder>] node .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs
// Ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1). Playwright WebKit and the
// installed Chrome on the Mac; nothing here is device-verified.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';

const DIST = process.env.PROBE_DIST;
if (!DIST || !path.isAbsolute(DIST) || path.resolve(DIST) === path.resolve('app/dist')) throw new Error('PROBE_DIST must be an absolute path to a scratch build');
const SHOTS = process.env.PROBE_SHOTS ?? null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const MEASURES = JSON.parse(readFileSync('.planning/canvas-generators/threerules-measure.json', 'utf8'));

// The board's typed words (threerules-capture.json `words`), so its heights can be compared.
const WORDS = { name: 'softer', why: 'Less sucrose, to try a softer scoop.', taste: 'Coconut first, then a clean finish.' };
const COCONUT = '/notebook/coconut/coconut-v2';
const BELLY = '/notebook/underbelly-light-base/underbelly-light-base-v2';
const DETAIL = 'It can’t be opened on this version any more. Your words stay here until you discard them.';
const REFUSED = 'Next version draft kept. Discard it before opening Next version.';
const CHANGED = 'This version has changed. Save as new version instead.';
const SWAPPED = 'A different draft is shown now.';
const READ_IT = 'This is a different draft. Read it, then press Discard again.';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
function check(ok, line, seen) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${line}${ok ? '' : ` | ${JSON.stringify(seen)?.slice(0, 500)}`}`);
}
const freePort = () => new Promise((resolve) => {
  const server = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function until(read, ms = 4000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await read().catch(() => false)) return true;
    if (Date.now() > end) return false;
    await sleep(100);
  }
}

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
const draftOf = (page, id) => db(page, 'get', 'drafts', id);
const versionOf = (page, id) => db(page, 'get', 'versions', id);

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const textarea = (page, label) => page.locator(`textarea[aria-label="${label}"]`).first();
const has = async (locator) => (await locator.count()) > 0;
const valueOf = async (locator) => ((await has(locator)) ? locator.inputValue({ timeout: 1000 }).catch(() => null) : null);
// A step that the earlier build cannot do is skipped, so that every line after it is still read and fails.
async function press(page, name) {
  if (!(await has(button(page, name)))) return false;
  return button(page, name).click({ timeout: 2000 }).then(() => true, () => false);
}
async function fill(locator, value) {
  if (!(await until(() => has(locator), 2000))) return false;
  return locator.fill(value, { timeout: 2000 }).then(() => true, () => false);
}
const block = (page) => page.locator('.notebook-kept-draft');
const notice = (page) => page.locator('.page-status').first().textContent({ timeout: 500 }).catch(() => '');
const blockWords = (page) => page.evaluate(() => {
  const k = document.querySelector('.notebook-kept-draft');
  if (!k) return null;
  return {
    lead: k.querySelector('.sc-lead')?.textContent,
    detail: k.querySelector('.sc-body')?.textContent,
    entries: [...k.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling.textContent]),
    buttons: [...k.querySelectorAll('button')].map((b) => b.textContent),
  };
});
const measure = (page) => page.evaluate(() => {
  const k = document.querySelector('.notebook-kept-draft');
  if (!k) return null;
  const B = (e) => e.getBoundingClientRect();
  const state = k.querySelector('.sc-state');
  const band = document.querySelector('.notebook-band');
  const wide = document.documentElement.clientWidth;
  return {
    block: [B(state).width, B(state).height],
    blockTop: B(state).top - B(band).bottom,
    discard: [B(k.querySelector('button')).width, B(k.querySelector('button')).height],
    past: [...k.querySelectorAll('*')].filter((e) => B(e).width > 0 && B(e).right > wide + 0.5).length,
    sideways: document.documentElement.scrollWidth - wide,
  };
});
// The board's figures are strings: "640 by 241.2", "28px".
function beside(seen, board) {
  if (!seen) return false;
  const pair = (text) => text.split(' by ').map(Number);
  const near = (a, b) => Math.abs(a - b) <= 1;
  return (
    pair(board.block).every((n, i) => near(seen.block[i], n)) &&
    near(seen.blockTop, parseFloat(board.blockTop)) &&
    pair(board.discard).every((n, i) => near(seen.discard[i], n)) &&
    seen.past === 0 &&
    seen.sideways <= 0
  );
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };

const go = async (page, base, at) => {
  await page.goto(base + at, { waitUntil: 'load' });
  await page.waitForSelector(at === '/' ? '.home__name' : '.notebook-recipe__name', { timeout: 15000 });
  await sleep(900);
};
// Leaves a page whose form holds words: the debounce first, then another address.
const leave = async (page, base) => {
  await sleep(700);
  await go(page, base, '/');
};
// The app's own Export, read back.
async function exportFrom(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export').click()]);
  return JSON.parse(readFileSync(await download.path(), 'utf8'));
}
// The app's own Import of a changed export; `landed` reads the store.
async function importInto(page, file, landed) {
  await page.locator('input[type="file"]').first().setInputFiles({ name: 'probe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  const ok = await until(landed, 6000);
  await sleep(400);
  return ok;
}
const without = (rowId) => (version) => ({ ...version, rows: version.rows.filter((row) => row.id !== rowId), method: version.method.map((step) => ({ ...step, uses: step.uses?.filter((id) => id !== rowId) })) });
const hasRow = async (page, versionId, rowId) => (await versionOf(page, versionId)).rows.some((row) => row.id === rowId);
const gramsOf = (version, rowId) => version.rows.find((row) => row.id === rowId)?.portions[0].grams;

async function typeNextVersion(page, fields) {
  await press(page, 'Next version');
  await fill(textarea(page, 'Version name'), fields.name);
  await fill(textarea(page, 'Why'), fields.why);
  for (const [label, value] of fields.grams) await fill(textarea(page, `${label}, grams`), value);
}

// Tabs from the recipe's Rename button until the button named has the focus.
async function tabTo(page, name) {
  await button(page, 'Rename').focus({ timeout: 2000 });
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press('Tab');
    if ((await page.evaluate(() => document.activeElement?.textContent?.trim())) === name) return true;
  }
  return false;
}

// 1 to 3: a Next version that lost an ingredient to an Import in another window.
async function kept(engine, context, base) {
  const a = await context.newPage();
  const b = await context.newPage();
  await go(a, base, COCONUT);
  await typeNextVersion(a, { name: WORDS.name, why: WORDS.why, grams: [['Sucrose', '30'], ['Dextrose', '88']] });
  await leave(a, base);
  const stored = await draftOf(a, 'coconut-v2');
  check(stored?.payload.versionLabel === WORDS.name && stored.payload.rows['row-03'].portions[0].grams === '88', `${engine} KEEP the typed Next version is kept`, stored);

  // Import only adds since 261225-041, so the second window writes the changed version itself, as scene `older` does.
  await go(b, base, '/');
  await db(b, 'put', 'versions', without('row-03')(await versionOf(b, 'coconut-v2')));
  check(!(await hasRow(b, 'coconut-v2', 'row-03')), `${engine} KEEP a write from a second window takes Dextrose out`);

  await go(a, base, COCONUT);
  const shown = await blockWords(a);
  check(shown !== null && same(await draftOf(a, 'coconut-v2'), stored), `${engine} LOSS opening the page keeps the record and shows the block`, [shown, await draftOf(a, 'coconut-v2')]);
  check(
    same(shown, {
      lead: 'Next version draft no longer fits',
      detail: DETAIL,
      entries: [['Version name', WORDS.name], ['Why', WORDS.why], ['Sucrose', '30 g'], ['Dextrose', '88 g']],
      buttons: ['Discard'],
    }),
    `${engine} LOSS the block's words are the board's, only what was typed`,
    shown,
  );
  const sizes = await measure(a);
  const board = MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'].da1;
  check(beside(sizes, board), `${engine} LOSS 1366: block ${board.block}, ${board.blockTop} under the head, Discard ${board.discard}, nothing past the window`, sizes);
  await shot(a, `${engine}-1366-block`);

  await press(a, 'Next version');
  await until(async () => (await notice(a)) === REFUSED, 2500);
  const focus = await a.evaluate(() => document.activeElement?.textContent?.trim());
  check((await notice(a)) === REFUSED && !(await has(textarea(a, 'Why'))) && focus === 'Next version', `${engine} LOSS Next version opens no form, says why, and keeps the focus`, [await notice(a), focus]);
  await shot(a, `${engine}-1366-refused`);

  await a.reload({ waitUntil: 'load' });
  await a.waitForSelector('.notebook-recipe__name');
  await sleep(900);
  check(same(await blockWords(a), shown) && shown !== null && same(await draftOf(a, 'coconut-v2'), stored), `${engine} LOSS after a reload the block and the record are there again`, await blockWords(a));

  const reached = (await has(block(a))) && (await tabTo(a, 'Discard').catch(() => false));
  if (reached) await a.keyboard.press('Enter');
  await until(async () => !(await has(block(a))), 3000);
  await sleep(300);
  const heading = await a.evaluate(() => document.activeElement?.classList.contains('notebook-version__identity') ?? false);
  check(reached && !(await has(block(a))) && (await draftOf(a, 'coconut-v2')) === null, `${engine} LOSS Discard by keyboard ends the draft and its block`, [reached, await draftOf(a, 'coconut-v2')]);
  check(reached && (await notice(a)) === 'Draft discarded.' && heading, `${engine} LOSS it says Draft discarded. and the version's heading has the focus`, [await notice(a), heading]);
  await shot(a, `${engine}-1366-discarded`);
}

// 4: a window whose catalog is older than an Import elsewhere; then Discard over a draft another window has replaced.
async function twoWindows(engine, context, base) {
  const a = await context.newPage();
  await go(a, base, '/');
  await a.evaluate(() => { window.probeLoad = 'first'; });
  const b = await context.newPage();
  await go(b, base, '/');
  const file = await exportFrom(b);
  const zing = { ...file.problems[0], id: 'probe-zing', name: 'Zing', order: 99 };
  check(await importInto(b, { ...file, problems: [...file.problems, zing] }, async () => (await db(b, 'get', 'problems', 'probe-zing')) !== null), `${engine} KEEP the app's own Import in a second window adds a problem`);
  await go(b, base, COCONUT);
  await press(b, 'Record another');
  await fill(textarea(b, 'At the machine'), 'firm, kept words');
  await press(b, 'Add tasting');
  await press(b, 'Zing');
  await leave(b, base);
  const batch = await draftOf(b, 'coconut-v2');
  check(batch?.payload.defects.includes('Zing') === true, `${engine} KEEP a batch naming the new problem is kept`, batch);
  await b.close();

  await a.bringToFront();
  await a.getByRole('link', { name: 'Coconut', exact: true }).first().click();
  await until(() => has(textarea(a, 'At the machine')), 4000);
  await sleep(500);
  const zingPressed = await a.getByRole('button', { name: 'Zing', exact: true }).first().getAttribute('aria-pressed', { timeout: 1000 }).catch(() => null);
  const sameLoad = await a.evaluate(() => window.probeLoad === 'first');
  check(sameLoad && (await valueOf(textarea(a, 'At the machine'))) === 'firm, kept words' && zingPressed === 'true', `${engine} LOSS the window loaded before the Import, gone there by a link, opens the form with the new problem`, [sameLoad, await valueOf(textarea(a, 'At the machine')), zingPressed, await draftOf(a, 'coconut-v2')]);
  await press(a, 'Cancel');
  await sleep(500);

  // A Next version that no longer fits, shown in window 1.
  await typeNextVersion(a, { name: 'First', why: 'first words', grams: [] });
  await leave(a, base);
  const first = await draftOf(a, 'coconut-v2');
  if (first) {
    delete first.payload.rows['row-03'];
    await db(a, 'put', 'drafts', first);
  }
  await go(a, base, COCONUT);
  const shown = await has(block(a));
  // Window 2 discards it and keeps another.
  const c = await context.newPage();
  await go(c, base, COCONUT);
  const discarded = await press(c, 'Discard');
  await until(async () => (await draftOf(c, 'coconut-v2')) === null, 3000);
  await typeNextVersion(c, { name: 'Second', why: 'window two words', grams: [] });
  await leave(c, base);
  await c.close();
  await a.bringToFront();
  const pressed = await press(a, 'Discard');
  await sleep(1200);
  const now = await draftOf(a, 'coconut-v2');
  check(shown && discarded && pressed && now?.payload.reason === 'window two words', `${engine} LOSS Discard in window 1 does not delete the draft window 2 has written since`, [shown, discarded, pressed, now?.payload.reason]);
  check(shown && pressed && (await valueOf(textarea(a, 'Why'))) === 'window two words', `${engine} LOSS window 1 then opens window 2's words`, [await valueOf(textarea(a, 'Why')), await blockWords(a)]);
}

// 4b (261224-ov8): Discard on a draft that window 2 has already ended.
async function gone(engine, context, base) {
  const a = await context.newPage();
  await go(a, base, COCONUT);
  await typeNextVersion(a, { name: 'First', why: 'first words', grams: [] });
  await leave(a, base);
  const row = await draftOf(a, 'coconut-v2');
  delete row.payload.rows['row-03'];
  await db(a, 'put', 'drafts', row);
  await go(a, base, COCONUT);
  const c = await context.newPage();
  await go(c, base, COCONUT);
  await press(c, 'Discard');
  await until(async () => (await draftOf(c, 'coconut-v2')) === null, 3000);
  await a.bringToFront();
  const shown = await has(block(a));
  const reached = shown && (await tabTo(a, 'Discard').catch(() => false));
  if (reached) await a.keyboard.press('Enter');
  await until(async () => !(await has(block(a))), 3000);
  await sleep(300);
  const seen = [shown, reached, await notice(a), await a.evaluate(() => document.activeElement?.className), await has(block(a))];
  check(shown && reached && !seen[4] && seen[2] === 'This draft is already gone.' && seen[3].includes('notebook-version__identity'), `${engine} LOSS Discard on a draft window 2 has ended says so and the version's heading has the focus`, seen);
}

// 4c (261226-tit): window 2 has put another draft in place of the one window 1 shows.
async function swapped(engine, context, base) {
  const a = await context.newPage();
  await go(a, base, COCONUT);
  await typeNextVersion(a, { name: 'First', why: 'first words', grams: [] });
  await leave(a, base);
  const lose = async (page) => {
    const row = await draftOf(page, 'coconut-v2');
    delete row.payload.rows['row-03'];
    await db(page, 'put', 'drafts', row);
  };
  await lose(a);
  await go(a, base, COCONUT);
  const c = await context.newPage();
  await go(c, base, COCONUT);
  await press(c, 'Discard');
  await until(async () => (await draftOf(c, 'coconut-v2')) === null, 3000);
  await typeNextVersion(c, { name: 'Second', why: 'window two words', grams: [] });
  await leave(c, base);
  await lose(c);
  const theirs = await draftOf(c, 'coconut-v2');
  await c.close();
  await a.bringToFront();
  const shown = await has(block(a));
  const reached = shown && (await tabTo(a, 'Discard').catch(() => false));
  if (reached) await a.keyboard.press('Enter');
  await until(async () => (await notice(a)) === READ_IT, 3000);
  await sleep(300);
  const look = async () => ({
    words: await blockWords(a),
    // The block's own hidden status, the line before it.
    spoken: await a.evaluate(() => document.querySelector('.notebook-kept-draft')?.previousElementSibling?.textContent ?? null),
    said: await notice(a),
    kept: await draftOf(a, 'coconut-v2'),
    focus: await a.evaluate(() => document.activeElement?.textContent?.trim()),
  });
  const first = await look();
  check(
    reached &&
      theirs !== null &&
      first.words?.detail === `${SWAPPED} ${DETAIL}` &&
      first.words.entries.some(([label, text]) => label === 'Why' && text === 'window two words') &&
      first.spoken === `Next version draft no longer fits. ${SWAPPED}` &&
      first.said === READ_IT &&
      same(first.kept, theirs) &&
      first.focus === 'Discard',
    `${engine} LOSS 261226-tit: the first Discard after a swap deletes nothing, says so, and keeps the focus`,
    [reached, first],
  );
  await shot(a, `${engine}-1366-swapped`);
  if (reached) await a.keyboard.press('Enter');
  await until(async () => !(await has(block(a))), 3000);
  await sleep(300);
  const after = [await has(block(a)), await draftOf(a, 'coconut-v2'), await notice(a), await a.evaluate(() => document.activeElement?.className)];
  check(
    reached && !after[0] && after[1] === null && after[2] === 'Draft discarded.' && after[3].includes('notebook-version__identity'),
    `${engine} LOSS 261226-tit: the second Discard ends it, and the version's heading has the focus`,
    after,
  );
}

// 5: the right version written back in the window that shows the block.
async function backup(engine, context, base) {
  // Import only adds since 261225-041, so both changes of the version are written by the probe, as in scene `older`.
  const a = await context.newPage();
  const b = await context.newPage();
  await go(a, base, BELLY);
  await typeNextVersion(a, { name: 'Mine', why: 'less powder', grams: [['Dextrose', '40']] });
  await leave(a, base);
  await go(b, base, '/');
  const right = await versionOf(b, 'underbelly-light-base-v2');
  await db(b, 'put', 'versions', without('row-05')(structuredClone(right)));
  await go(a, base, BELLY);
  const shown = await has(block(a));
  await db(a, 'put', 'versions', right);
  check(await hasRow(a, 'underbelly-light-base-v2', 'row-05'), `${engine} KEEP the right version is written back in the window on the page`);
  await sleep(400);
  check(shown && (await has(block(a))), `${engine} LOSS the block stands after a write in its own window`, [shown, await has(block(a))]);
  await press(a, 'Next version');
  await until(() => has(textarea(a, 'Why')), 3000);
  const words = [await valueOf(textarea(a, 'Version name')), await valueOf(textarea(a, 'Why')), await valueOf(textarea(a, 'Dextrose, grams'))];
  check(same(words, ['Mine', 'less powder', '40']), `${engine} LOSS the next press opens the form with the words`, words);
}

// 5b: Save over a version that has moved since the draft was typed.
async function moved(engine, context, base) {
  // Import only adds since 261225-041, so the second window writes the moved version itself, as in scene `older`.
  const a = await context.newPage();
  const b = await context.newPage();
  await go(a, base, BELLY);
  await typeNextVersion(a, { name: 'Mine', why: 'less powder', grams: [['Dextrose', '40']] });
  await leave(a, base);
  await go(b, base, '/');
  const nudged = await versionOf(b, 'underbelly-light-base-v2');
  const sucrose = gramsOf(nudged, 'row-04');
  nudged.rows.find((row) => row.id === 'row-04').portions[0].grams = sucrose + 5;
  await db(b, 'put', 'versions', nudged);
  check(gramsOf(await versionOf(b, 'underbelly-light-base-v2'), 'row-04') === sucrose + 5, `${engine} KEEP a write from the second window moves the version`);
  await go(a, base, BELLY);
  check((await valueOf(textarea(a, 'Why'))) === 'less powder', `${engine} KEEP the draft comes back on the moved version with its words`, await valueOf(textarea(a, 'Why')));
  await press(a, 'Save over this version');
  await sleep(1200);
  const stored = await versionOf(a, 'underbelly-light-base-v2');
  const said = await a.locator('.notebook-ceremony').first().textContent({ timeout: 500 }).catch(() => '');
  check(gramsOf(stored, 'row-04') === sucrose + 5, `${engine} LOSS Save over this version does not write the old amounts over the newer version`, gramsOf(stored, 'row-04'));
  check(said.includes(CHANGED) && (await valueOf(textarea(a, 'Why'))) === 'less powder' && (await draftOf(a, 'underbelly-light-base-v2')) !== null, `${engine} LOSS it says "${CHANGED}" and the words stay`, [said, await valueOf(textarea(a, 'Why'))]);
}

// 6: a tasting on the phone.
async function phone(engine, context, base) {
  const a = await context.newPage();
  await go(a, base, COCONUT);
  await press(a, 'Record tasting');
  await fill(textarea(a, 'How did it turn out?'), WORDS.taste);
  await fill(a.locator('label:has-text("Tasted") input[type="date"]').first(), '2026-12-22');
  await sleep(700);
  await go(a, base, '/');
  const row = await draftOf(a, 'coconut-v2');
  check(row?.kind === 'amend' && row.payload.note === WORDS.taste, `${engine} KEEP the phone's tasting is kept`, row);
  // A field a later build added: no text of its own, so the board's two lines are all that is listed.
  if (row) await db(a, 'put', 'drafts', { ...row, payload: { ...row.payload, later: 7 } });
  await go(a, base, COCONUT);
  const shown = await blockWords(a);
  check(
    a.url().endsWith('/batch/coconut-v2-batch-01') &&
      same([shown?.lead, shown?.entries], ['Tasting draft no longer fits', [['Tasted', '22 Dec 2026'], ['How did it turn out?', WORDS.taste]]]),
    `${engine} LOSS 393: the tasting's block stands on its batch's page with its words`,
    [a.url(), shown],
  );
  const sizes = await measure(a);
  const board = MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'].dd2;
  check(beside(sizes, board), `${engine} LOSS 393: block ${board.block}, ${board.blockTop} under the head, Discard ${board.discard}, no sideways scroll`, sizes);
  await shot(a, `${engine}-393-block`);
  if (await has(button(a, 'Record tasting'))) await button(a, 'Record tasting').tap({ timeout: 2000 }).catch(() => {});
  const refused = 'Tasting draft kept. Discard it before recording a tasting.';
  await until(async () => (await notice(a)) === refused, 2500);
  check((await notice(a)) === refused && !(await has(textarea(a, 'How did it turn out?'))), `${engine} LOSS 393: Record tasting is refused in words`, await notice(a));
  await shot(a, `${engine}-393-refused`);
  const tapped = (await has(button(a, 'Discard'))) && (await button(a, 'Discard').tap({ timeout: 2000 }).then(() => true, () => false));
  await until(async () => !(await has(block(a))), 3000);
  await sleep(300);
  check(tapped && !(await has(block(a))) && (await draftOf(a, 'coconut-v2')) === null, `${engine} LOSS 393: Discard by touch ends it`, [tapped, await draftOf(a, 'coconut-v2')]);
}

// 7: a draft kept by the live build, which has no typedOn.
async function older(engine, context, base) {
  const a = await context.newPage();
  await go(a, base, COCONUT);
  await typeNextVersion(a, { name: WORDS.name, why: WORDS.why, grams: [['Dextrose', '88']] });
  await leave(a, base);
  const row = await draftOf(a, 'coconut-v2');
  if (row) {
    const { typedOn: _typedOn, ...rest } = row;
    await db(a, 'put', 'drafts', rest);
  }
  await db(a, 'put', 'versions', without('row-03')(await versionOf(a, 'coconut-v2')));
  await go(a, base, COCONUT);
  const shown = await blockWords(a);
  check(shown?.entries.some(([label, text]) => label === 'Ingredient no longer here' && text === '88 g') === true && shown.entries.some(([label, text]) => label === 'Why' && text === WORDS.why), `${engine} LOSS a draft without typedOn shows all it holds, the lost ingredient without its name`, shown);
  await shot(a, `${engine}-1366-older`);
}

const DESK = { viewport: { width: 1366, height: 1024 } };
const HAND = { viewport: { width: 393, height: 852 }, hasTouch: true };
const SCENES = [[kept, DESK], [twoWindows, DESK], [gone, DESK], [swapped, DESK], [backup, DESK], [moved, DESK], [phone, HAND], [older, DESK]];

async function run(engine, type, options, base) {
  const browser = await type.launch(options);
  const errors = [];
  try {
    for (const [scene, device] of SCENES) {
      const context = await browser.newContext(device);
      context.on('weberror', (event) => errors.push(String(event.error())));
      try {
        await scene(engine, context, base);
      } catch (error) {
        check(false, `${engine} the probe threw in ${scene.name}`, String(error?.message ?? error).slice(0, 400));
      } finally {
        await context.close();
      }
    }
    check(errors.length === 0, `${engine} KEEP no page error`, errors);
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
