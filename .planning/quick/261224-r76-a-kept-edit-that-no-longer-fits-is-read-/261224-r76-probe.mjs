// 261224-r76: a kept Edit that no longer fits is read on its version's page (TR_Draft). What needs a real browser and no
// more: every way to it and back, focus, two windows, reloads, and the block with a long list. The rules are in the
// Vitest files.
//
// LOSS lines fail on a build of the commit before this quick; KEEP lines pass on both.
// Usage from the repo root, PROBE_DIST an absolute path to a scratch build, never app/dist:
//   PROBE_DIST=<scratch build> [PROBE_SHOTS=<folder>] node .planning/quick/261224-r76-a-kept-edit-that-no-longer-fits-is-read-/261224-r76-probe.mjs
// Both engines run at once, three scenes at a time in each, every scene in a context of its own.
// Ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1). Playwright WebKit and the
// installed Chrome on the Mac; nothing here is device-verified.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';

const DIST = process.env.PROBE_DIST;
if (!DIST || !path.isAbsolute(DIST) || path.resolve(DIST) === path.resolve('app/dist')) throw new Error('PROBE_DIST must be an absolute path to a scratch build');
const SHOTS = process.env.PROBE_SHOTS ?? null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const PAGE = '/notebook/r-probe/v-probe';
const EDIT = `${PAGE}/edit`;
const DETAIL = 'It can’t be opened on this version any more. Your words stay here until you discard them.';
const refused = (act) => `Edit draft kept. Discard it before ${act}.`;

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
const draftOf = (page) => db(page, 'get', 'drafts', 'v-probe');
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
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const go = async (page, base, at) => {
  await page.goto(base + at, { waitUntil: 'load' });
  await until(() => has(page.locator('h1, .notebook-recipe__name, textarea')), 15000);
  await sleep(700);
};
const at = (page, base) => page.url().slice(base.length);
const shown = async (page) => { await until(() => has(block(page)), 3000); return blockWords(page); };
const focusIsHeading = (page) => page.evaluate(() => document.activeElement?.classList.contains('notebook-version__identity') ?? false);
async function tabTo(page, name) {
  await button(page, 'Rename').focus({ timeout: 2000 });
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press('Tab');
    if ((await page.evaluate(() => document.activeElement?.textContent?.trim())) === name) return true;
  }
  return false;
}

// A first version with no batch, made from a seeded one, and an Edit typed on it through the page.
async function kept(page, base, typed = [['Recipe description', 'Typed words.']]) {
  await go(page, base, '/notebook');
  const model = await db(page, 'get', 'versions', 'pineapple-v1');
  const version = { ...model, id: 'v-probe', recipeId: 'r-probe', sheetCode: 'PRBE-2345', sheetTitle: 'Probe', sheetDescription: 'First words.', versionLabel: 'Version 1' };
  await db(page, 'put', 'recipes', { id: 'r-probe', name: 'Probe', description: 'First words.' });
  await db(page, 'put', 'versions', version);
  await go(page, base, EDIT);
  for (const [label, words] of typed) await fill(textarea(page, label), words);
  await sleep(600);
  return version;
}
// What a check brings in from another device.
async function aBatch(page) {
  const [model] = await db(page, 'all', 'batches');
  await db(page, 'put', 'batches', { ...model, id: 'b-probe', versionId: 'v-probe' });
}
const savedOver = (page, version) => db(page, 'put', 'versions', { ...version, versionLabel: 'Saved elsewhere' });
const ENTRIES = [['Recipe description', 'Typed words.']];

// The block beside the board, a refused press, a reload, and Discard by keyboard.
async function look(engine, context, base) {
  const a = await context.newPage();
  const version = await kept(a, base);
  await go(a, base, '/');
  await savedOver(a, version);
  await go(a, base, PAGE);
  const words = await shown(a);
  check(same(words, { lead: 'Edit draft no longer fits', detail: DETAIL, entries: ENTRIES, buttons: ['Discard'] }), `${engine} LOSS the block's words are the board's, only what was typed`, words);
  const sizes = await measure(a);
  check(sizes && Math.abs(sizes.block[0] - 640) <= 1 && Math.abs(sizes.blockTop - 28) <= 1 && Math.abs(sizes.discard[1] - 44) <= 1 && sizes.past === 0 && sizes.sideways <= 0, `${engine} LOSS 1366: 640 wide, 28 under the head, Discard 44 high, nothing past the window`, sizes);
  await shot(a, `${engine}-1366-block`);
  for (const [name, act] of [['Edit', 'opening Edit'], ['Next version', 'opening Next version'], ['Record batch', 'recording a batch']]) {
    const pressed = await press(a, name);
    await until(async () => (await notice(a)) === refused(act), 2500);
    const seen = [pressed, await notice(a), at(a, base), await a.evaluate(() => document.activeElement?.textContent?.trim())];
    check(same(seen, [true, refused(act), PAGE, name]), `${engine} LOSS ${name} opens nothing, says why, and keeps the focus`, seen);
  }
  await a.reload({ waitUntil: 'load' });
  check(same(await shown(a), words) && words !== null, `${engine} LOSS after a reload the block is there again`);
  const reached = (await has(block(a))) && (await tabTo(a, 'Discard').catch(() => false));
  if (reached) await a.keyboard.press('Enter');
  await until(async () => !(await has(block(a))), 3000);
  await sleep(300);
  const ended = [reached, await draftOf(a), await notice(a), await focusIsHeading(a)];
  check(same(ended, [true, null, 'Draft discarded.', true]), `${engine} LOSS Discard by keyboard ends it, says so, and the heading has the focus`, ended);
  // The bar's Import, which names a kept edit, knows that it has ended.
  const chooser = a.waitForEvent('filechooser', { timeout: 2500 }).then(() => true, () => false);
  await press(a, 'Import');
  check(reached && (await chooser), `${engine} LOSS Import opens the file chooser after Discard, with no page left between`, await notice(a));
}

// Every way to it, and back.
async function ways(engine, context, base) {
  const a = await context.newPage();
  await kept(a, base);
  await go(a, base, '/notebook');
  await aBatch(a);
  await a.reload({ waitUntil: 'load' });
  await sleep(700);
  await press(a, 'Resume editing');
  check(same((await shown(a))?.entries, ENTRIES) && at(a, base) === PAGE, `${engine} LOSS the Notebook's Resume editing leads to the block`, [at(a, base), await blockWords(a)]);
  await a.goBack();
  await until(async () => at(a, base) === '/notebook', 3000);
  check(at(a, base) === '/notebook', `${engine} KEEP Back leads to the Notebook`, at(a, base));
  await a.goForward();
  check(same((await shown(a))?.entries, ENTRIES) && at(a, base) === PAGE, `${engine} LOSS and Forward to the block`, at(a, base));
  const hops = [];
  a.on('framenavigated', () => hops.push(at(a, base)));
  await go(a, base, EDIT);
  const words = await shown(a);
  await sleep(1000);
  check(words !== null && at(a, base) === PAGE && hops.length <= 3, `${engine} LOSS the edit address leads there, once`, [at(a, base), hops]);
  await go(a, base, '/');
  await a.getByRole('link', { name: 'Go to draft', exact: true }).first().click({ timeout: 2000 }).catch(() => {});
  check(same((await shown(a))?.entries, ENTRIES) && at(a, base) === PAGE, `${engine} LOSS Home names it, and Go to draft leads there`, at(a, base));
}

// The editor open as a batch comes in; then a second window.
async function open(engine, context, base) {
  const a = await context.newPage();
  await kept(a, base);
  const b = await context.newPage();
  await go(b, base, PAGE);
  await aBatch(b);
  await press(a, 'Save');
  await until(() => has(a.locator('.notebook-ceremony p.field-error')), 3000);
  const line = await a.locator('.notebook-ceremony p.field-error').first().textContent({ timeout: 500 }).catch(() => null);
  check(line === 'This version has a batch now and can no longer be edited.' && (await valueOf(textarea(a, 'Recipe description'))) === 'Typed words.', `${engine} KEEP an open editor: Save is refused in today's words and the words stay`, line);
  await b.reload({ waitUntil: 'load' });
  const words = () => b.evaluate(() => document.querySelector('.sc-ask__words')?.textContent ?? null);
  check(same((await shown(b))?.entries, ENTRIES), `${engine} LOSS window 2 shows the block while the editor is still open`, await blockWords(b));
  check((await notice(b)) === '' && (await words()) === null && (await draftOf(b)) !== null, `${engine} LOSS and says no sentence: it only arrived`, [await notice(b), await words()]);
  // Its Discard is held while the editor is open in window 1 (17.1).
  const stored = await draftOf(b);
  const used = 'Sprinkles is being used in another window. What is typed there is kept.';
  await press(b, 'Discard');
  await until(async () => (await words()) === used, 3000);
  await sleep(300);
  check((await words()) === used && same(await draftOf(b), stored) && (await has(block(b))), `${engine} LOSS window 2's Discard meanwhile gives the notice and deletes nothing`, [await words(), await draftOf(b)]);
  await fill(textarea(a, 'Recipe description'), 'Typed last.');
  // Straight after the last word, inside the draft's 250 ms, by a link of the bar.
  await a.locator('a[href="/"]:visible').first().click({ timeout: 2000 }).catch(() => {});
  await a.getByRole('link', { name: 'Go to draft', exact: true }).first().click({ timeout: 3000 }).catch(() => {});
  check(same((await shown(a))?.entries, [['Recipe description', 'Typed last.']]), `${engine} LOSS its next opening shows the block with the last words typed`, await blockWords(a));
  await b.reload({ waitUntil: 'load' });
  await shown(b);
  await press(b, 'Discard');
  await until(async () => (await draftOf(b)) === null, 3000);
  await press(a, 'Discard');
  await until(async () => !(await has(block(a))), 3000);
  await sleep(300);
  const seen = [await notice(b), await notice(a), await has(block(a)), await focusIsHeading(a)];
  check(same(seen, ['Draft discarded.', 'This draft is already gone.', false, true]), `${engine} LOSS discarded in window 2; window 1 says that it is already gone`, seen);
}

// 393: the desk-only page leads there too.
async function phone(engine, context, base) {
  const a = await context.newPage();
  await a.setViewportSize({ width: 1366, height: 852 });
  await kept(a, base);
  await go(a, base, '/');
  await a.setViewportSize({ width: 393, height: 852 });
  await go(a, base, EDIT);
  check((await a.locator('main, body').first().textContent()).includes('Edit kept. Finish it in a wider window.'), `${engine} KEEP 393: an edit that fits is finished in a wider window`);
  await aBatch(a);
  await go(a, base, EDIT);
  const words = await shown(a);
  const text = await a.locator('body').textContent();
  check(same(words?.entries, ENTRIES) && at(a, base) === PAGE && !text.includes('Finish it in a wider window'), `${engine} LOSS 393: one that does not is read on the version's page`, [at(a, base), words]);
  const sizes = await measure(a);
  check(sizes && Math.abs(sizes.block[0] - 353) <= 1 && Math.abs(sizes.blockTop - 24) <= 1 && sizes.past === 0 && sizes.sideways <= 0, `${engine} LOSS 393: 353 wide, 24 under the head, no sideways scroll`, sizes);
  await shot(a, `${engine}-393-block`);
  const tapped = await button(a, 'Discard').tap({ timeout: 2000 }).then(() => true, () => false);
  await until(async () => (await draftOf(a)) === null, 3000);
  check(tapped && (await draftOf(a)) === null, `${engine} LOSS 393: Discard by touch ends it`);
}

// An edit kept by the build before this one: all it holds, a long list, at both widths.
async function older(engine, context, base) {
  const a = await context.newPage();
  await kept(a, base, [['Recipe description', 'Typed words.']]);
  await go(a, base, '/');
  const { typedOn: _typedOn, ...row } = await draftOf(a);
  // The longest name in the library, on two steps.
  const [longest] = (await db(a, 'all', 'library')).sort((x, y) => y.entry.name.length - x.entry.name.length);
  row.payload.rows.push({ id: 'row-long', libraryId: longest.id, portions: [{ step: 1, grams: '7' }, { step: 2, grams: '8' }] });
  await db(a, 'put', 'drafts', row);
  await aBatch(a);
  await go(a, base, PAGE);
  const words = await shown(a);
  const texts = words?.entries.map(([, text]) => text) ?? [];
  const amounts = row.payload.rows.flatMap((line) => line.portions.map((portion) => `${portion.grams} g`));
  const steps = row.payload.method.map((step) => step.instruction).filter((text) => text !== '');
  check(words !== null && ['Probe', 'Typed words.', ...amounts, ...steps].every((text) => texts.includes(text)) && !words.entries.some(([label]) => label.includes('no longer here')), `${engine} LOSS an edit without typedOn shows all it holds, every ingredient by name`, words);
  for (const width of [1366, 393]) {
    await a.setViewportSize({ width, height: 852 });
    await sleep(400);
    const sizes = await measure(a);
    const narrowest = await a.evaluate(() => Math.min(...[...document.querySelectorAll('.notebook-kept-draft dd')].map((dd) => dd.getBoundingClientRect().width)));
    check(sizes && sizes.past === 0 && sizes.sideways <= 0 && narrowest >= 180, `${engine} LOSS ${width}: the long list stays inside the window, and the words keep their width beside the longest name`, [sizes, narrowest]);
    await shot(a, `${engine}-${width}-older`);
  }
}

const DESK = { viewport: { width: 1366, height: 1024 } };
const HAND = { viewport: { width: 393, height: 852 }, hasTouch: true };
const SCENES = [[look, DESK], [ways, DESK], [open, DESK], [phone, HAND], [older, DESK]];
const AT_ONCE = 3;

async function run(engine, type, options, base) {
  const browser = await type.launch(options);
  const errors = [];
  const waiting = [...SCENES];
  const next = async () => {
    for (let entry = waiting.shift(); entry; entry = waiting.shift()) {
      const [scene, device] = entry;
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
  };
  try {
    await Promise.all(Array.from({ length: AT_ONCE }, next));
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
  await Promise.all([['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].map(([engine, type, options]) =>
    run(engine, type, options, base).catch((error) => check(false, `${engine} the probe threw`, String(error?.message ?? error).slice(0, 400))),
  ));
} finally {
  server.kill();
}
console.log(failed === 0 ? `PROBE PASS ${passed} checks` : `PROBE FAIL ${failed} lines, ${passed} passed`);
process.exit(failed === 0 ? 0 : 1);
