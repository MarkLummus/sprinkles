// Phase 17.1: one editing window per browser, in two real windows. What needs a real browser: real Web Locks and
// BroadcastChannel between two pages, focus by keyboard and mouse, the notice beside the board, a window that is gone,
// asleep or hung, and a window still on an older build. The rules are in the Vitest files.
//
// Scene `swap`: Next version from the press to the swap and back, and where focus is after a Record batch and a Correct
// are put away. Scene `forms` (plan 05): a Rename saved from the window that lost the place, and Record tasting on the
// phone's width. Scene `renaming` (261226-tio): Cancel of Rename gives it the focus, and words typed in Rename keep the
// page from the Edit page; (261227-c2o) a link and Back keep the recipe with them, and the form goes along within it.
// Scene `editors` (plan 06): New recipe and Edit, by the Notebook and by their addresses, a swap each
// way, and the name form. Scene `import` (plan 07): Import with one window and beside another's form. Playwright's
// WebKit opens a chooser with no gesture and reports none for showPicker, so there it proves the order of the calls and
// the words, not the chooser, and nothing about the iPad. Scene `silent`: the holder closed, reloaded, crashed (Chrome),
// hung, frozen (Chrome) or away and back (Chrome), the pressing window hung, and locks that never answer. WebKit's own
// back/forward cache is 17.1-bfcache.mjs. Scene `reads`, on the central build: an Import, a rename and a Clear across two
// windows of one device, signed out too. Scene `old`, run only with PROBE_OLD (a build from before the form took the
// place; the release list never runs it): the two builds on one origin.
//
// Usage, each path absolute, a scratch build and never app/dist. PROBE_DIST is made with SPRINKLES_CENTRAL=on and
// served by the dev entry with a local D1 (the sync walk's); PROBE_PLAIN, without it, is what every other scene uses.
//   PROBE_DIST=<central build> PROBE_PLAIN=<plain build> WRANGLER=app/node_modules/.bin/wrangler [PROBE_OLD=<older build>] \
//     node .planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs
// Ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1). Playwright WebKit and the
// installed Chrome on the Mac, at the same time; nothing here is device-verified.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { freePort, goThisDevice, openRecipe, renameRecipe, restartEntry, startEntry, stopEntry } from '../17-changes-travel-between-the-devices/17-sync-walk.mjs';
import { joinDevice } from '../16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';

const APP_DIST = fileURLToPath(new URL('../../../app/dist', import.meta.url));
const build = (value, name) => {
  if (!value || !path.isAbsolute(value) || path.resolve(value) === APP_DIST) throw new Error(`${name} must be an absolute path to a scratch build`);
  return value;
};
const CENTRAL = build(process.env.PROBE_DIST, 'PROBE_DIST');
const PLAIN = build(process.env.PROBE_PLAIN, 'PROBE_PLAIN');
const OLD = process.env.PROBE_OLD ? build(process.env.PROBE_OLD, 'PROBE_OLD') : null;
const MEASURES = JSON.parse(readFileSync(new URL('../../canvas-generators/threerules-measure.json', import.meta.url), 'utf8'));

const USED = 'Sprinkles is being used in another window. What is typed there is kept.';
const LOST_DRAFT = 'Sprinkles is now being used in another window. Your draft is kept.';
const LOST_WORDS = 'Sprinkles is now being used in another window. What you typed is still here.';
const KEPT = 'Draft kept. Cancel discards it.';
const elsewhere = (act) => `This version is open in another tab. Save or cancel it there before ${act}.`;
const RENAME_ELSEWHERE = 'This recipe is open in another tab. Save or cancel it there before renaming it.';
const PROBLEM = 'Freezer burn probe';
const V2 = '/notebook/coconut/coconut-v2';
const V1 = '/notebook/coconut/coconut-v1';

let passed = 0;
let failed = 0;
function check(ok, line, seen) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${line}${ok ? '' : ` | ${JSON.stringify(seen)?.slice(0, 600)}`}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Waits for a state; answers whether it came.
async function until(read, ms = 6000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await read().catch(() => false)) return true;
    if (Date.now() > end) return false;
    await sleep(25);
  }
}

// One origin over one build or two: index.html and the service worker are the current build's, a hashed file whichever
// build has it, so that a window loaded before the switch keeps its own.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
async function serve(first, ...others) {
  let current = first;
  const dirs = [first, ...others];
  const server = createServer((request, response) => {
    const asked = path.normalize(decodeURIComponent(new URL(request.url, 'http://probe').pathname));
    const found = [current, ...dirs].map((dir) => path.join(dir, asked)).find((file) => existsSync(file) && statSync(file).isFile());
    const file = found ?? path.join(current, 'index.html');
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    response.end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    use(dir) {
      current = dir;
    },
    close: () => new Promise((resolve) => {
      server.closeAllConnections();
      server.close(resolve);
    }),
  };
}

const go = async (page, base, at) => {
  await page.goto(base + at, { waitUntil: 'load' });
  await page.waitForSelector('.notebook-recipe__name', { timeout: 15000 });
};
const draftRow = (page, id = 'coconut-v2') => page.evaluate((key) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction('drafts', 'readonly');
    const request = tx.objectStore('drafts').get(key);
    tx.oncomplete = () => { base.close(); resolve(request.result ?? null); };
    tx.onerror = () => reject(tx.error);
  };
}), id);

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const nextForm = (page) => page.locator('form[aria-label="Next version"]');
const hasForm = async (page) => (await nextForm(page).count()) > 0;
const field = (page, label) => page.locator(`textarea[aria-label="${label}"]`).first();
const valueOf = async (page, label) => ((await field(page, label).count()) ? field(page, label).inputValue() : null);
const status = (page) => page.locator('p.page-status').first().textContent({ timeout: 500 }).catch(() => '');
const noticeOf = (page) => page.evaluate(() => document.querySelector('.sc-ask__words')?.textContent ?? null);
const actsOf = (page) => page.evaluate(() => [...document.querySelectorAll('.sc-ask button')].map((one) => one.textContent));
const focusOn = (page) => page.evaluate(() => {
  const on = document.activeElement;
  if (!on || on === document.body) return 'body';
  return on.classList.contains('sc-ask__words') ? 'the words' : on.textContent.trim();
});
// A click in the page's own task, for two windows at one moment.
const clickNow = (page, name) => page.evaluate((words) => {
  const found = [...document.querySelectorAll('button')].find((one) => one.textContent.trim() === words);
  found?.click();
  return Boolean(found);
}, name);

// The notice as the board measures it, in the board's own strings.
const measure = (page) => page.evaluate(() => {
  const notice = document.querySelector('.sc-ask');
  if (!notice) return null;
  const box = (element) => element.getBoundingClientRect();
  const round = (n) => Math.round(n * 10) / 10;
  const size = (element) => `${round(box(element).width)} by ${round(box(element).height)}`;
  const words = notice.querySelector('.sc-ask__words');
  const [first, second] = notice.querySelectorAll('button');
  const token = document.createElement('i');
  token.style.color = 'var(--app-background)';
  notice.append(token);
  const white = getComputedStyle(token).color;
  token.remove();
  return {
    notice: size(notice),
    lines: Math.round(box(words).height / parseFloat(getComputedStyle(words).lineHeight)),
    foot: `${Math.round(innerHeight - box(notice).bottom)}px`,
    b0: size(first),
    b1: size(second),
    white: getComputedStyle(first).color === white,
    past: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});
function beside(seen, board) {
  if (!seen) return false;
  const near = (a, b) => a.split(' by ').every((n, i) => Math.abs(Number(n) - Number(b.split(' by ')[i])) <= 1);
  return near(seen.notice, board.notice) && near(seen.b0, board.b0) && near(seen.b1, board.b1) && seen.lines === board.lines && seen.foot === board.foot && seen.past <= 0 && seen.white;
}

async function swap(engine, context) {
  const server = await serve(PLAIN);
  const board = MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'];
  try {
    const one = await context.newPage();
    const two = await context.newPage();
    await go(one, server.base, V2);
    await go(two, server.base, V2);
    check((await noticeOf(two)) === null, `${engine} with no form open neither window says anything`, await noticeOf(two));

    await button(one, 'Next version').click();
    await field(one, 'Version name').fill('softer');
    await field(one, 'Why').fill('Less sucrose.');
    await until(async () => (await draftRow(one))?.payload.reason === 'Less sucrose.');

    await button(two, 'Next version').focus();
    await two.keyboard.press('Enter');
    await until(async () => (await noticeOf(two)) === USED);
    check((await noticeOf(two)) === USED && !(await hasForm(two)) && same(await actsOf(two), ['Cancel', 'Use it here']) && (await focusOn(two)) === 'the words', `${engine} by keyboard: no form, the notice with Cancel and Use it here, the words focused`, [await noticeOf(two), await actsOf(two), await focusOn(two)]);
    const asked = await measure(two);
    check(beside(asked, board.wb1), `${engine} the notice after a press is the board's ${board.wb1.notice}, ${board.wb1.foot} above the foot, Cancel ${board.wb1.b0} in --app-background`, asked);
    await button(two, 'Cancel').click();
    check((await noticeOf(two)) === null && (await focusOn(two)) === 'Next version', `${engine} Cancel: the notice goes and focus is on Next version`, [await noticeOf(two), await focusOn(two)]);
    await button(two, 'Next version').click();
    await until(async () => (await noticeOf(two)) === USED);
    await two.keyboard.press('Escape');
    check((await noticeOf(two)) === null && (await focusOn(two)) === 'Next version', `${engine} by mouse, then Escape: the notice goes and focus is on Next version`, [await noticeOf(two), await focusOn(two)]);

    await button(two, 'Next version').click();
    await until(async () => (await noticeOf(two)) === USED);
    // Use it here right after the last key, inside the debounce.
    await field(one, 'Why').focus();
    await one.keyboard.press('End');
    await one.keyboard.type(' Last key.');
    await button(two, 'Use it here').click();
    await until(async () => (await hasForm(two)) && (await noticeOf(one)) === LOST_DRAFT);
    const row = await draftRow(two);
    check((await valueOf(two, 'Version name')) === 'softer' && (await valueOf(two, 'Why')) === 'Less sucrose. Last key.' && (await status(two)) === KEPT && (await noticeOf(two)) === null, `${engine} Use it here opens the form with every word, "${KEPT}"`, [await valueOf(two, 'Why'), await status(two), await noticeOf(two)]);
    check(!(await hasForm(one)) && (await noticeOf(one)) === LOST_DRAFT && same(await actsOf(one), ['Close', 'Use it here']) && (await focusOn(one)) === 'Next version', `${engine} the other window: form closed, "${LOST_DRAFT}", focus on Next version`, [await noticeOf(one), await actsOf(one), await focusOn(one)]);
    check(row?.payload.reason === 'Less sucrose. Last key.' && row.payload.versionLabel === 'softer', `${engine} the draft row holds the last keys`, row);
    const lost = await measure(one);
    check(beside(lost, board.wd1), `${engine} the notice in the window that lost it is the board's ${board.wd1.notice}`, lost);
    await sleep(400);
    check(same(await draftRow(two), row), `${engine} the draft row is equal across the swap`, [row, await draftRow(two)]);

    await button(one, 'Use it here').click();
    await until(async () => (await hasForm(one)) && (await noticeOf(two)) === LOST_DRAFT);
    check((await valueOf(one, 'Why')) === 'Less sucrose. Last key.' && !(await hasForm(two)) && (await noticeOf(two)) === LOST_DRAFT, `${engine} and back: the first window has its words, the second has lost the place`, [await valueOf(one, 'Why'), await noticeOf(two)]);
    await sleep(400);
    check(same(await draftRow(one), row), `${engine} the draft row is equal across the swap back`, [row, await draftRow(one)]);
    await button(two, 'Close').click();
    check((await noticeOf(two)) === null && (await focusOn(two)) === 'Next version', `${engine} Close in the window that lost it: focus is on Next version`, [await noticeOf(two), await focusOn(two)]);
    await nextForm(one).getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await draftRow(one)) === null);

    // Use it here in the same moment as a press in the other window.
    const wrong = [];
    // What the pressing window was told: that it had lost the place it got, or that it was refused it.
    const told = { lost: 0, refused: 0 };
    for (let i = 0; i < 20; i += 1) {
      await button(one, 'Next version').click();
      await until(() => hasForm(one));
      await button(two, 'Next version').click();
      await until(async () => (await noticeOf(two)) === USED);
      await nextForm(one).getByRole('button', { name: 'Cancel', exact: true }).click();
      await until(async () => !(await hasForm(one)));
      // Which window goes first changes from round to round.
      const presses = [() => clickNow(two, 'Use it here'), () => clickNow(one, 'Next version')];
      if (i % 2) presses.reverse();
      const clicked = await Promise.all(presses.map((press) => press()));
      const count = async () => Number(await hasForm(one)) + Number(await hasForm(two));
      await until(async () => (await count()) === 1, 4000);
      await sleep(150);
      const seen = [await hasForm(one), await hasForm(two)];
      if (!clicked.every(Boolean) || Number(seen[0]) + Number(seen[1]) !== 1) wrong.push({ i, clicked, seen, notices: [await noticeOf(one), await noticeOf(two)] });
      const said = await noticeOf(one);
      if (said === USED) told.refused += 1;
      else if (said?.startsWith('Sprinkles is now')) told.lost += 1;
      const holder = seen[0] ? one : two;
      const rest = seen[0] ? two : one;
      if (await noticeOf(rest)) await rest.locator('.sc-ask button').first().click();
      if (await hasForm(holder)) await nextForm(holder).getByRole('button', { name: 'Cancel', exact: true }).click();
      await until(async () => (await count()) === 0);
    }
    check(wrong.length === 0, `${engine} Use it here in the same moment as a press in the other window, 20 times: one form each time (the other press lost the place ${told.lost}, was refused ${told.refused})`, wrong);

    // Where focus is after a Record batch and a Correct are put away for another window.
    for (const [kind, at, name] of [['record', V2, /^Record (batch|another)$/], ['amend', `${V2}/batch/coconut-v2-batch-01`, /^Correct$/]]) {
      await go(one, server.base, at);
      await go(two, server.base, V1);
      const opener = one.getByRole('button', { name }).first();
      const words = (await opener.textContent()).trim();
      await opener.click();
      await field(one, 'At the machine').fill(`typed in a ${kind}`);
      await until(async () => (await draftRow(one))?.kind === kind);
      await button(two, 'Next version').click();
      await until(async () => (await noticeOf(two)) === USED);
      await button(two, 'Use it here').click();
      await until(async () => (await noticeOf(one)) === LOST_DRAFT && (await field(one, 'At the machine').count()) === 0);
      await sleep(100);
      check((await noticeOf(one)) === LOST_DRAFT && (await field(one, 'At the machine').count()) === 0 && (await focusOn(one)) === words, `${engine} ${words} put away for another window: focus is on ${words}`, [await noticeOf(one), await focusOn(one)]);
      await nextForm(two).getByRole('button', { name: 'Cancel', exact: true }).click();
      await until(async () => !(await hasForm(two)));
      await button(one, 'Close').click();
      await one.getByRole('button', { name }).first().click();
      await until(async () => (await field(one, 'At the machine').count()) === 1);
      await button(one, 'Cancel').click();
      await until(async () => (await draftRow(one)) === null);
    }
  } finally {
    await server.close();
  }
}

// A window on an older build and one on this build, on one origin: the old one loads, then this build is served.
async function old(engine, context) {
  const server = await serve(OLD, PLAIN);
  const name = path.basename(OLD);
  try {
    const before = await context.newPage();
    await go(before, server.base, V2);
    server.use(PLAIN);
    await button(before, 'Next version').click();
    await field(before, 'Why').fill('typed in the old window');
    await until(async () => (await draftRow(before))?.payload.reason === 'typed in the old window');
    const row = await draftRow(before);

    const after = await context.newPage();
    await go(after, server.base, V2);
    await until(async () => (await status(after)) === elsewhere('opening the draft here'));
    check((await status(after)) === elsewhere('opening the draft here') && (await noticeOf(after)) === null && !(await hasForm(after)), `${engine} ${name}: this build arrives beside an old window's form: today's sentence, no notice, no form`, [await status(after), await noticeOf(after)]);
    await button(after, 'Next version').click();
    await until(async () => (await status(after)) === elsewhere('opening Next version'));
    check((await status(after)) === elsewhere('opening Next version') && (await noticeOf(after)) === null && !(await hasForm(after)), `${engine} ${name}: Next version here says today's sentence`, [await status(after), await noticeOf(after)]);
    check((await valueOf(before, 'Why')) === 'typed in the old window' && same(await draftRow(before), row), `${engine} ${name}: the old window's words and draft stand`, [await valueOf(before, 'Why'), await draftRow(before)]);

    // Another version: both can have a form, as today.
    await go(after, server.base, V1);
    await button(after, 'Next version').click();
    await until(() => hasForm(after));
    check((await hasForm(after)) && (await hasForm(before)) && (await noticeOf(after)) === null, `${engine} ${name}: on another version both windows have a form`, [await hasForm(after), await hasForm(before), await noticeOf(after)]);
    await nextForm(after).getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => !(await hasForm(after)));

    // The other way round: this build holds the version's form.
    await nextForm(before).getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await draftRow(before)) === null);
    await go(after, server.base, V2);
    await button(after, 'Next version').click();
    await field(after, 'Why').fill('typed in this build');
    await until(async () => (await draftRow(after))?.payload.reason === 'typed in this build');
    const mine = await draftRow(after);
    await button(before, 'Next version').click();
    await until(async () => (await status(before)) === elsewhere('opening Next version'));
    check((await status(before)) === elsewhere('opening Next version') && !(await hasForm(before)), `${engine} ${name}: Next version in the old window says its own sentence`, [await status(before)]);
    await sleep(400);
    check((await valueOf(after, 'Why')) === 'typed in this build' && same(await draftRow(after), mine) && (await noticeOf(after)) === null, `${engine} ${name}: this window's form, words and draft stand`, [await valueOf(after, 'Why'), await noticeOf(after)]);
    await nextForm(after).getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await draftRow(after)) === null);

    // The old window's form on a first version: the Edit address and Discard here.
    const PAGE = '/notebook/probe/probe-v1';
    const EDIT = `${PAGE}/edit`;
    const description = (page) => valueOf(page, 'Recipe description');
    const editor = async (page) => (await field(page, 'Recipe name').count()) === 1 && (await field(page, 'Version name').count()) === 1;
    await firstVersion(after);
    server.use(OLD);
    const older = await context.newPage();
    await go(older, server.base, PAGE);
    server.use(PLAIN);
    await button(older, 'Edit').click();
    await field(older, 'Recipe description').fill('typed in the old editor');
    await until(async () => (await draftRow(older, 'probe-v1'))?.payload.description === 'typed in the old editor');
    const theirs = await draftRow(older, 'probe-v1');
    await after.goto(server.base + EDIT, { waitUntil: 'load' });
    // An edit is kept, so the sentence names the draft, not Edit.
    await until(async () => (await status(after)) === elsewhere('opening the draft here'));
    check((await status(after)) === elsewhere('opening the draft here') && new URL(after.url()).pathname === PAGE && !(await editor(after)) && (await noticeOf(after)) === null, `${engine} ${name}: the Edit address here says today's sentence on the version's page`, [await status(after), after.url(), await noticeOf(after)]);
    // A batch recorded on the version meanwhile: the kept edit no longer fits, and Discard is offered.
    await aBatchOn(after, 'probe-v1');
    await go(after, server.base, PAGE);
    await until(async () => (await after.getByRole('button', { name: 'Discard', exact: true }).count()) === 1);
    await button(after, 'Discard').click();
    await until(async () => (await status(after)) === elsewhere('discarding the draft here'));
    await sleep(300);
    check((await status(after)) === elsewhere('discarding the draft here') && (await noticeOf(after)) === null && same(await draftRow(after, 'probe-v1'), theirs) && (await description(older)) === 'typed in the old editor', `${engine} ${name}: Discard here says today's sentence, and the old window's words and draft stand`, [await status(after), await draftRow(after, 'probe-v1'), await description(older)]);
    await noBatch(after, 'probe-batch');
    await button(older, 'Cancel').click();
    await until(async () => (await draftRow(older, 'probe-v1')) === null);

    // This build's editor on that version, and Next version in the old window.
    await after.goto(server.base + EDIT, { waitUntil: 'load' });
    await until(() => editor(after));
    await field(after, 'Recipe description').fill('typed in the new editor');
    await until(async () => (await draftRow(after, 'probe-v1'))?.payload.description === 'typed in the new editor');
    const ours = await draftRow(after, 'probe-v1');
    await button(older, 'Next version').click();
    await until(async () => (await status(older)) === elsewhere('opening Next version'));
    check((await status(older)) === elsewhere('opening Next version') && !(await hasForm(older)), `${engine} ${name}: Next version in the old window says its own sentence beside this build's editor`, await status(older));
    await sleep(400);
    check((await editor(after)) && (await description(after)) === 'typed in the new editor' && same(await draftRow(after, 'probe-v1'), ours) && (await noticeOf(after)) === null, `${engine} ${name}: the editor, its words and its draft stand`, [await description(after), await noticeOf(after)]);
    await button(after, 'Cancel').click();
    await until(async () => (await draftRow(after, 'probe-v1')) === null);
    await older.close();

    // Rename (D-19): the old window has it open with words.
    const band = (page) => page.locator('.notebook-recipe__form');
    await go(after, server.base, V2);
    await button(before, 'Rename').click();
    await field(before, 'Recipe name').fill('typed in the old window');
    await button(after, 'Rename').click();
    await until(async () => (await status(after)) === RENAME_ELSEWHERE && (await band(after).count()) === 0);
    check((await status(after)) === RENAME_ELSEWHERE && (await band(after).count()) === 0 && (await focusOn(after)) === 'Rename', `${engine} ${name}: Rename here closes again with its sentence, focus on Rename`, [await status(after), await band(after).count(), await focusOn(after)]);
    check((await valueOf(before, 'Recipe name')) === 'typed in the old window', `${engine} ${name}: the old window keeps the words of its Rename`, await valueOf(before, 'Recipe name'));
    await band(before).getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await band(before).count()) === 0);
    // A lost Rename in another window of this build refuses nobody.
    const third = await context.newPage();
    await go(third, server.base, V2);
    await go(after, server.base, V2);
    await button(after, 'Rename').click();
    await field(after, 'Recipe name').fill('typed in this build');
    await button(third, 'Rename').click();
    await until(async () => (await noticeOf(third)) === USED);
    await button(third, 'Use it here').click();
    await until(async () => (await band(third).count()) === 1 && (await noticeOf(after)) === LOST_WORDS);
    await band(third).getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await band(third).count()) === 0);
    await button(third, 'Rename').click();
    await sleep(700);
    check((await band(third).count()) === 1 && (await status(third)) !== RENAME_ELSEWHERE && (await noticeOf(third)) === null && (await band(after).count()) === 1, `${engine} ${name}: with only a lost Rename in another window of this build, Rename opens and stays`, [await band(third).count(), await status(third), await noticeOf(third), await band(after).count()]);
  } finally {
    await server.close();
  }
}

const rowOf = (page, store, id) => page.evaluate(([name, key]) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction(name, 'readonly');
    const request = tx.objectStore(name).get(key);
    tx.oncomplete = () => { base.close(); resolve(request.result ?? null); };
    tx.onerror = () => reject(tx.error);
  };
}), [store, id]);
// The batch as it stood before it was tasted, so that the band offers Record tasting.
const untaste = (page, id) => page.evaluate((key) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction('batches', 'readwrite');
    const request = tx.objectStore('batches').get(key);
    request.onsuccess = () => {
      const { tasting, ...batch } = request.result;
      tx.objectStore('batches').put(batch);
    };
    tx.oncomplete = () => { base.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  };
}), id);

async function forms(engine, context) {
  const server = await serve(PLAIN);
  const board = MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'];
  try {
    const one = await context.newPage();
    const two = await context.newPage();
    await go(one, server.base, V2);
    await go(two, server.base, V2);
    const band = (page) => page.locator('.notebook-recipe__form');
    const press = (page, name) => band(page).getByRole('button', { name, exact: true }).click();
    const name = (await rowOf(one, 'recipes', 'coconut')).name;

    await button(one, 'Rename').click();
    await field(one, 'Recipe description').fill('words of window one');
    await button(two, 'Rename').click();
    await until(async () => (await noticeOf(two)) === USED);
    check((await noticeOf(two)) === USED && (await band(two).count()) === 0, `${engine} Rename beside an open Rename: no form, the notice`, [await noticeOf(two), await band(two).count()]);
    await button(two, 'Use it here').click();
    await until(async () => (await band(two).count()) === 1 && (await noticeOf(one)) === LOST_WORDS);
    check((await valueOf(one, 'Recipe description')) === 'words of window one' && (await noticeOf(one)) === LOST_WORDS && (await valueOf(two, 'Recipe name')) === name, `${engine} the window that lost it keeps its Rename and its words: "${LOST_WORDS}"`, [await valueOf(one, 'Recipe description'), await noticeOf(one)]);
    const lost = await measure(one);
    check(beside(lost, board.kb1), `${engine} that notice is the board's ${board.kb1.notice}`, lost);

    const before = await rowOf(one, 'recipes', 'coconut');
    await press(one, 'Save');
    await until(async () => (await noticeOf(one)) === USED);
    await sleep(300);
    check((await noticeOf(one)) === USED && (await band(one).count()) === 1 && same(await rowOf(one, 'recipes', 'coconut'), before), `${engine} its Save is held: the notice, nothing saved`, [await noticeOf(one), await rowOf(one, 'recipes', 'coconut')]);
    await field(two, 'Recipe name').fill('Named in window two');
    await press(two, 'Save');
    await until(async () => (await band(two).count()) === 0);
    check((await focusOn(two)) === 'Rename', `${engine} after a Save in one window focus is on Rename`, await focusOn(two));
    await until(async () => (await noticeOf(one)) === null);
    await press(one, 'Save');
    await until(async () => (await band(one).count()) === 0);
    const after = await rowOf(one, 'recipes', 'coconut');
    check(after.name === 'Named in window two' && after.description === 'words of window one', `${engine} window 1's Save then leaves both in the recipes row`, after);
    check((await one.locator('.notebook-recipe__name').textContent()) === 'Named in window two', `${engine} and its band shows the other window's name`, await one.locator('.notebook-recipe__name').textContent());

    // The phone's one job, by touch.
    await untaste(one, 'coconut-v2-batch-01');
    await one.setViewportSize({ width: 393, height: 852 });
    await two.setViewportSize({ width: 393, height: 852 });
    await go(one, server.base, V2);
    await go(two, server.base, V2);
    const tastingWords = (page) => page.locator('.notebook-log textarea').first();
    await button(one, 'Record tasting').tap();
    await tastingWords(one).fill('tasted in window one');
    await until(async () => JSON.stringify(await draftRow(one)).includes('tasted in window one'));
    await button(two, 'Record tasting').tap();
    await until(async () => (await noticeOf(two)) === USED);
    const phone = async (page) => {
      const seen = await measure(page);
      const gap = await page.evaluate(() => Math.round(document.querySelector('nav.shell__tabs').getBoundingClientRect().top - document.querySelector('.sc-ask').getBoundingClientRect().bottom));
      return seen && { ...seen, footTabs: `${gap}px` };
    };
    // The board's phone frame is measured with its 1px border, so its foot is one more.
    const close = (a, b) => Math.abs(parseFloat(a) - parseFloat(b)) <= 1;
    const onPhone = (seen, drawn) => Boolean(seen) && beside(seen, { ...drawn, foot: seen.foot }) && close(seen.foot, drawn.foot) && close(seen.footTabs, drawn.footTabs);
    const asked = await phone(two);
    check(onPhone(asked, board.wn1), `${engine} at 393 the notice after a tap is the board's ${board.wn1.notice}, ${board.wn1.footTabs} above the tab row`, asked);
    await button(two, 'Use it here').tap();
    await until(async () => (await tastingWords(two).count()) === 1 && (await noticeOf(one)) === LOST_DRAFT);
    check((await tastingWords(two).inputValue()) === 'tasted in window one', `${engine} at 393 Use it here opens the tasting with the words typed in the other window`, await tastingWords(two).inputValue());
    const left = await phone(one);
    check(onPhone(left, board.wn3), `${engine} at 393 the notice in the window that lost it is the board's ${board.wn3.notice}`, left);
  } finally {
    await server.close();
  }
}

// A page that is not a recipe page: drawn once `selector` is there.
const openAt = async (page, base, at, selector) => {
  await page.goto(base + at, { waitUntil: 'load' });
  await page.waitForSelector(selector, { timeout: 15000 });
};
const allDrafts = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction('drafts', 'readonly');
    const request = tx.objectStore('drafts').getAll();
    tx.oncomplete = () => { base.close(); resolve(request.result); };
    tx.onerror = () => reject(tx.error);
  };
}));
// A recipe of one first version with no batch, so that Edit is offered: a copy of a seeded one.
const firstVersion = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction(['recipes', 'versions'], 'readwrite');
    const recipe = tx.objectStore('recipes').get('underbelly-light-base');
    const version = tx.objectStore('versions').get('underbelly-light-base-v2');
    version.onsuccess = () => {
      tx.objectStore('recipes').put({ ...recipe.result, id: 'probe', name: 'Probe recipe' });
      tx.objectStore('versions').put({ ...version.result, id: 'probe-v1', recipeId: 'probe', parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: 'PRBE-0001' });
    };
    tx.oncomplete = () => { base.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  };
}));

const aBatchOn = (page, versionId) => page.evaluate((id) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction('batches', 'readwrite');
    const request = tx.objectStore('batches').get('coconut-v2-batch-01');
    request.onsuccess = () => tx.objectStore('batches').put({ ...request.result, id: 'probe-batch', versionId: id });
    tx.oncomplete = () => { base.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  };
}), versionId);
const noBatch = (page, id) => page.evaluate((key) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const base = open.result;
    const tx = base.transaction('batches', 'readwrite');
    tx.objectStore('batches').delete(key);
    tx.oncomplete = () => { base.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  };
}), id);

// Rename by keyboard (261226-tio): Cancel gives focus back, and typed words keep the page from the Edit page. Then by
// links and Back (261227-c2o): typed words keep the recipe.
async function renaming(engine, context) {
  const server = await serve(PLAIN);
  try {
    const page = await context.newPage();
    const PAGE = '/notebook/probe/probe-v1';
    const band = page.locator('.notebook-recipe__form');
    const enter = async (name) => {
      await button(page, name).focus();
      await page.keyboard.press('Enter');
    };
    await go(page, server.base, V2);
    await enter('Rename');
    await until(async () => (await band.count()) === 1);
    await enter('Cancel');
    await until(async () => (await band.count()) === 0);
    check((await focusOn(page)) === 'Rename', `${engine} Rename and Cancel by keyboard: focus is on Rename`, await focusOn(page));

    await firstVersion(page);
    await go(page, server.base, PAGE);
    await enter('Rename');
    await until(async () => (await band.count()) === 1);
    await field(page, 'Recipe name').fill('Typed in Rename');
    await enter('Edit');
    const words = 'Save or cancel your changes to Probe recipe before opening Edit.';
    await until(async () => (await status(page)) === words);
    await sleep(300);
    const seen = [new URL(page.url()).pathname, await valueOf(page, 'Recipe name'), await status(page), await focusOn(page)];
    check(same(seen, [PAGE, 'Typed in Rename', words, 'Edit']), `${engine} a name typed in Rename, then Edit by keyboard: the address and the words stay, "${words}", focus on Edit`, seen);

    // Leaving. A load makes a new document, which Back is not held for, so everything after Home is reached by the app's
    // own links. The first page goes, since its form has the editing place.
    await page.close();
    const one = await context.newPage();
    const at = () => new URL(one.url()).pathname;
    const form = one.locator('.notebook-recipe__form');
    const search = one.locator('a[href="/search"]:visible').first();
    const held = 'Save or cancel your changes to Coconut before leaving this page.';
    const name = 'Typed in Rename';
    const back = () => one.evaluate(() => history.back());
    const toV2 = async () => {
      await one.locator(`main a[href="${V2}"]`).first().click();
      await one.waitForSelector('.notebook-recipe__name');
    };
    const typeName = async () => {
      await button(one, 'Rename').click();
      await until(async () => (await form.count()) === 1);
      await field(one, 'Recipe name').fill(name);
    };
    await openAt(one, server.base, '/', `main a[href="${V2}"]`);
    await search.click();
    await until(async () => at() === '/search');
    await one.locator('.shell__brand a').click();
    await until(async () => at() === '/');
    await toV2();
    await typeName();
    await search.click();
    await until(async () => (await status(one)) === held);
    await one.evaluate(() => scrollTo(0, 500));
    const idx = await one.evaluate(() => history.state.idx);
    await back();
    await sleep(200);
    await back();
    await sleep(500);
    const stayed = [at(), await one.evaluate(() => history.state.idx), await one.evaluate(() => scrollY), await valueOf(one, 'Recipe name'), await status(one)];
    check(same(stayed, [V2, idx, 500, name, held]), `${engine} a name typed, the Search link, then Back twice: the address, the history entry, the scroll place and the words stay, "${held}"`, stayed);

    await one.locator(`main a[href="${V1}"]`).first().click();
    await until(async () => at() === V1 && (await valueOf(one, 'Recipe name')) === name);
    await sleep(300);
    const along = [at(), await valueOf(one, 'Recipe name'), await one.evaluate(() => document.activeElement?.classList.contains('notebook-version__identity') ?? false)];
    await form.getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await form.count()) === 0);
    await back();
    await until(async () => at() === V2);
    along.push(at());
    await back();
    await until(async () => at() === '/');
    along.push(at());
    check(same(along, [V1, name, true, V2, '/']), `${engine} the History link to V1: the form goes along with its words, focus on the version heading; after Cancel, Back and Back reach V2 and Home`, along);

    await toV2();
    await typeName();
    const two = await context.newPage();
    await go(two, server.base, V2);
    await button(two, 'Rename').click();
    await until(async () => (await noticeOf(two)) === USED);
    await button(two, 'Use it here').click();
    await until(async () => (await noticeOf(one)) === LOST_WORDS);
    await search.click();
    await sleep(300);
    const refused = [at(), await valueOf(one, 'Recipe name'), await one.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? null)];
    check(same(refused, [V2, name, 'Recipe name']), `${engine} the place lost to another window, then the Search link: the address and the words stay, focus in the name field`, refused);
  } finally {
    await server.close();
  }
}

async function editors(engine, context) {
  const server = await serve(PLAIN);
  const board = MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'];
  try {
    const one = await context.newPage();
    const two = await context.newPage();
    const NOTEBOOK = '/notebook';
    const NEW = '/notebook/new';
    const PAGE = '/notebook/probe/probe-v1';
    const EDIT = `${PAGE}/edit`;
    const at = (page) => new URL(page.url()).pathname;
    const nameForm = (page) => page.locator('form[aria-label="New recipe"] textarea[aria-label="Name"]');
    const editor = async (page) => (await field(page, 'Recipe name').count()) === 1 && (await field(page, 'Version name').count()) === 1;
    const draft = async (page) => (await allDrafts(page))[0] ?? null;
    const state = async (page) => [at(page), await editor(page), await noticeOf(page), await actsOf(page)];
    await openAt(one, server.base, NOTEBOOK, '.nb__count');
    await openAt(two, server.base, NOTEBOOK, '.nb__count');

    // The name form.
    const focused = await one.evaluate(() => {
      [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === 'New recipe').click();
      return document.activeElement?.getAttribute('aria-label') ?? null;
    });
    check(focused === 'Name', `${engine} New recipe opens in the task of the press, with focus on Name`, focused);
    await nameForm(one).fill('Basil');
    await button(two, 'New recipe').click();
    await until(async () => (await noticeOf(two)) === USED);
    check((await noticeOf(two)) === USED && (await nameForm(two).count()) === 0 && at(two) === NOTEBOOK && same(await actsOf(two), ['Cancel', 'Use it here']), `${engine} New recipe beside an open name form: no form, the address stays, the notice`, await state(two));
    const asked = await measure(two);
    check(beside(asked, board.ka1), `${engine} that notice is the board's ${board.ka1.notice}`, asked);
    await button(two, 'Use it here').click();
    await until(async () => (await nameForm(two).count()) === 1 && (await noticeOf(one)) === LOST_WORDS);
    check((await nameForm(one).inputValue()) === 'Basil' && (await noticeOf(one)) === LOST_WORDS && (await nameForm(two).inputValue()) === '', `${engine} the name form that lost it keeps its name: "${LOST_WORDS}"`, [await noticeOf(one), await nameForm(two).count()]);
    const lost = await measure(one);
    check(beside(lost, board.kb2), `${engine} that notice is the board's ${board.kb2.notice}`, lost);
    await button(one, 'Start').click();
    await until(async () => (await noticeOf(one)) === USED);
    await sleep(300);
    check((await noticeOf(one)) === USED && at(one) === NOTEBOOK && (await draft(one)) === null, `${engine} its Start is held: the notice, nothing stored`, [await noticeOf(one), await draft(one)]);
    await two.locator('form[aria-label="New recipe"]').getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await noticeOf(one)) === null);
    await button(one, 'Start').click();
    await until(() => editor(one));
    await sleep(300);
    const started = [at(one), await valueOf(one, 'Recipe name'), await one.evaluate(() => history.state?.usr ?? null), await status(one)];
    check(same(started, [NEW, 'Basil', null, '']), `${engine} Start once the other has finished: the editor, the route state cleared, no "${KEPT}"`, started);

    // The New recipe editor, by the Notebook.
    // The plain build has no channel between windows' stores, so the other window reads the kept row at a load.
    await openAt(two, server.base, NOTEBOOK, 'li.nb__draft .nb__name');
    await button(two, 'Resume').click();
    await until(async () => (await noticeOf(two)) === USED);
    check((await noticeOf(two)) === USED && at(two) === NOTEBOOK && !(await editor(two)), `${engine} Resume beside the open editor: the notice, the address stays`, await state(two));
    await field(one, 'Recipe description').fill('Typed in one.');
    await field(one, 'Recipe description').focus();
    await one.keyboard.press('End');
    await one.keyboard.type(' Last key.');
    await button(two, 'Use it here').click();
    await until(async () => (await editor(two)) && (await noticeOf(one)) === LOST_DRAFT);
    const row = await draft(two);
    check(at(two) === NEW && (await valueOf(two, 'Recipe description')) === 'Typed in one. Last key.' && row?.payload.description === 'Typed in one. Last key.', `${engine} Use it here opens the editor with every word`, [at(two), await valueOf(two, 'Recipe description'), row?.payload.description]);
    check(at(one) === NOTEBOOK && !(await editor(one)) && same(await actsOf(one), ['Close', 'Use it here']), `${engine} the window that lost it is on the Notebook: "${LOST_DRAFT}"`, await state(one));
    await button(one, 'Use it here').click();
    await until(async () => (await editor(one)) && (await noticeOf(two)) === LOST_DRAFT);
    await sleep(400);
    check((await valueOf(one, 'Recipe description')) === 'Typed in one. Last key.' && at(two) === NOTEBOOK && same(await draft(one), row), `${engine} and back: the words are there and the draft row is equal`, [await valueOf(one, 'Recipe description'), at(two), await draft(one)]);

    // By the address.
    await openAt(two, server.base, NEW, '.nb__count');
    await until(async () => (await noticeOf(two)) === USED);
    check(at(two) === NOTEBOOK && (await noticeOf(two)) === USED && same(await actsOf(two), ['Close', 'Use it here']) && (await editor(one)) && same(await draft(one), row), `${engine} the New recipe address beside the editor: the Notebook with the notice, the editor and its draft stand`, await state(two));
    await button(two, 'Use it here').click();
    await until(async () => (await editor(two)) && (await noticeOf(one)) === LOST_DRAFT);
    check(at(two) === NEW && (await valueOf(two, 'Recipe description')) === 'Typed in one. Last key.' && at(one) === NOTEBOOK, `${engine} its Use it here opens the editor`, await state(two));
    await button(two, 'Cancel').click();
    await until(async () => (await draft(two)) === null);
    await until(async () => (await noticeOf(one)) === null);

    // The address opened right after a Start, then that window's Cancel: nothing may bring the draft back (plan 03).
    await openAt(one, server.base, NOTEBOOK, '.nb__count');
    await button(one, 'New recipe').click();
    await nameForm(one).fill('Quick');
    await button(one, 'Start').click();
    await until(() => editor(one));
    await openAt(two, server.base, NEW, '.nb__count');
    await until(async () => (await noticeOf(two)) === USED);
    await button(two, 'Use it here').click();
    await until(() => editor(two));
    await button(two, 'Cancel').click();
    await until(async () => (await draft(two)) === null);
    await sleep(600);
    check((await draft(two)) === null && !(await editor(one)), `${engine} the address right after a Start, then Cancel there: no draft is left`, [await draft(two), await state(one)]);

    // Edit: by the recipe page's button, then by its address.
    await firstVersion(one);
    await go(one, server.base, PAGE);
    await button(one, 'Edit').click();
    await until(() => editor(one));
    check(at(one) === EDIT && (await noticeOf(one)) === null, `${engine} Edit opens the editor`, await state(one));
    await two.goto(server.base + EDIT, { waitUntil: 'load' });
    await until(async () => (await noticeOf(two)) === USED);
    check(at(two) === PAGE && !(await editor(two)) && same(await actsOf(two), ['Close', 'Use it here']) && (await editor(one)), `${engine} the Edit address beside the editor: the recipe page with the notice`, await state(two));
    await button(two, 'Use it here').click();
    await until(async () => (await editor(two)) && (await noticeOf(one)) !== null);
    check(at(two) === EDIT && at(one) === PAGE && (await noticeOf(one)) === 'Sprinkles is now being used in another window.', `${engine} Use it here opens it; the untouched editor closes to its page with the shorter line`, [await state(one), await state(two)]);
    await field(two, 'Recipe name').evaluate((element) => {
      element.focus();
      element.setSelectionRange(element.value.length, element.value.length);
    });
    await two.keyboard.type(', edited');
    await button(one, 'Use it here').click();
    await until(async () => (await editor(one)) && (await noticeOf(two)) === LOST_DRAFT);
    check((await valueOf(one, 'Recipe name')) === 'Probe recipe, edited' && at(two) === PAGE && (await draft(one))?.payload.name === 'Probe recipe, edited', `${engine} and back, with words typed up to the press`, [await valueOf(one, 'Recipe name'), await state(two)]);
    await button(one, 'Cancel').click();
    await until(async () => (await draft(one)) === null);

    // Edit pressed in the same moment as Next version in the other window: the move never leaves room for both.
    const wrong = [];
    for (let i = 0; i < 6; i += 1) {
      await go(one, server.base, PAGE);
      await go(two, server.base, V2);
      const presses = [() => clickNow(one, 'Edit'), () => clickNow(two, 'Next version')];
      if (i % 2) presses.reverse();
      const clicked = await Promise.all(presses.map((press) => press()));
      const count = async () => Number(await editor(one)) + Number(await hasForm(two));
      await until(async () => (await count()) === 1, 4000);
      await sleep(250);
      const seen = [await editor(one), await hasForm(two)];
      if (!clicked.every(Boolean) || Number(seen[0]) + Number(seen[1]) !== 1) wrong.push({ i, clicked, seen, notices: [await noticeOf(one), await noticeOf(two)] });
      if (seen[0]) await button(one, 'Cancel').click();
      if (seen[1]) await nextForm(two).getByRole('button', { name: 'Cancel', exact: true }).click();
      await until(async () => (await count()) === 0);
    }
    check(wrong.length === 0, `${engine} Edit in the same moment as Next version in the other window, 6 times: one form each time`, wrong);
  } finally {
    await server.close();
  }
}

// The scene `import` (a reserved word for a function's name).
async function importing(engine, context) {
  const server = await serve(PLAIN);
  const board = MEASURES[engine === 'webkit' ? 'webkit' : 'chromium'];
  // The choosers Playwright reports after a click and then a showPicker.
  const shown = engine === 'webkit' ? 1 : 2;
  try {
    const one = await context.newPage();
    const two = await context.newPage();
    const choosers = [];
    two.on('filechooser', (chooser) => choosers.push(chooser));
    await go(one, server.base, V2);
    await openAt(two, server.base, '/', '.shell__tools');
    // Which of the hidden input's two calls opened the chooser.
    await two.evaluate(() => {
      const input = document.querySelector('input.shell__file-input');
      window.opened = [];
      for (const name of ['click', 'showPicker']) {
        const real = input[name];
        input[name] = function watched() {
          window.opened.push(name);
          return real.call(this);
        };
      }
    });
    const opened = () => two.evaluate(() => [...window.opened]);
    const panel = () => two.evaluate(() => document.querySelector('.shell__import-errors-title')?.textContent ?? null);

    await button(two, 'Import').click();
    await until(async () => choosers.length === 1);
    check(choosers.length === 1 && same(await opened(), ['click']) && (await noticeOf(two)) === null, `${engine} one window: Import opens the chooser by click, with no notice`, [choosers.length, await opened(), await noticeOf(two)]);

    await button(one, 'Next version').click();
    await until(() => hasForm(one));
    await sleep(200);
    await button(two, 'Import').click();
    await until(async () => (await noticeOf(two)) === USED);
    await sleep(300);
    check((await noticeOf(two)) === USED && choosers.length === 1 && same(await actsOf(two), ['Cancel', 'Use it here']) && (await focusOn(two)) === 'the words', `${engine} Import beside another window's form: no chooser, the notice`, [await noticeOf(two), choosers.length, await focusOn(two)]);
    const asked = await measure(two);
    check(beside(asked, board.ka3), `${engine} that notice on Home is the board's ${board.ka3.notice}`, asked);
    await button(two, 'Cancel').click();
    check((await noticeOf(two)) === null && (await focusOn(two)) === 'Import', `${engine} Cancel: focus is on Import`, [await noticeOf(two), await focusOn(two)]);
    await button(two, 'Import').click();
    await until(async () => (await noticeOf(two)) === USED);
    await button(two, 'Use it here').click();
    await until(async () => (await opened()).length === 2 && (await noticeOf(one)) !== null);
    await sleep(300);
    check(choosers.length === shown && same(await opened(), ['click', 'showPicker']) && (await noticeOf(two)) === null && (await focusOn(two)) === 'Import' && !(await hasForm(one)), `${engine} Use it here: the chooser opens by showPicker, focus is on Import, the other form is closed`, [choosers.length, await opened(), await focusOn(two), await hasForm(one)]);

    // The other window opens a form while that chooser is open.
    await button(one, 'Next version').click();
    await until(() => hasForm(one));
    await two.locator('input.shell__file-input').setInputFiles({ name: 'sprinkles-store.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
    await until(async () => (await noticeOf(two)) === USED);
    await sleep(200);
    check((await noticeOf(two)) === USED && (await panel()) === null && (await hasForm(one)), `${engine} a file chosen beside a form opened meanwhile: the notice, and the file is not read into the store`, [await noticeOf(two), await panel()]);
    await button(two, 'Use it here').click();
    await until(async () => (await panel()) !== null);
    check((await panel()) === 'This file can’t be imported' && choosers.length === shown && (await focusOn(two)) === 'Import', `${engine} Use it here imports that file`, [await panel(), choosers.length, await focusOn(two)]);

    // Words in the other window's form: the swap keeps them, and they are then in the way.
    await button(one, 'Next version').click();
    await field(one, 'Why').fill('typed before the Import');
    await until(async () => (await draftRow(one))?.payload.reason === 'typed before the Import');
    await button(two, 'Import').click();
    await until(async () => (await noticeOf(two)) === USED);
    await button(two, 'Use it here').click();
    await until(async () => new URL(two.url()).pathname === '/this-device' && (await noticeOf(one)) === LOST_DRAFT);
    await sleep(300);
    const heading = () => two.evaluate(() => document.activeElement?.textContent ?? null);
    check(new URL(two.url()).pathname === '/this-device' && (await heading()) === 'Before importing' && choosers.length === shown && same(await opened(), ['click', 'showPicker']) && (await draftRow(one))?.payload.reason === 'typed before the Import', `${engine} Use it here with words in the other form: "Before importing", no chooser, the draft kept`, [two.url(), await heading(), choosers.length]);
  } finally {
    await server.close();
  }
}

// Scene `silent`. Window 1 on the version with a Next version form whose words are in the store; window 2 was loaded
// before it opened, so it has heard of the form.
async function typedIn(context, server, words) {
  const one = await context.newPage();
  const two = await context.newPage();
  await go(one, server.base, V2);
  await go(two, server.base, V2);
  await button(one, 'Next version').click();
  await field(one, 'Why').fill(words);
  await until(async () => (await draftRow(two))?.payload.reason === words);
  return [one, two];
}
// Window 1 is gone: a plain press opens the form with its words, and nothing is asked.
async function plainPress(engine, how, two, words) {
  await button(two, 'Next version').click();
  await until(async () => (await valueOf(two, 'Why')) === words);
  await sleep(200);
  check((await valueOf(two, 'Why')) === words && (await noticeOf(two)) === null, `${engine} silent, ${how}: a plain press opens with the words, no notice`, [await valueOf(two, 'Why'), await noticeOf(two)]);
}

async function closed(engine, context) {
  const server = await serve(PLAIN);
  try {
    const [one, two] = await typedIn(context, server, 'typed before closing');
    await one.close();
    await plainPress(engine, 'the holder closed', two, 'typed before closing');
  } finally {
    await server.close();
  }
}

async function reloaded(engine, context) {
  const server = await serve(PLAIN);
  try {
    const [one, two] = await typedIn(context, server, 'typed before reloading');
    await one.reload({ waitUntil: 'load' });
    await until(async () => (await valueOf(one, 'Why')) === 'typed before reloading');
    await sleep(200);
    check((await valueOf(one, 'Why')) === 'typed before reloading' && (await noticeOf(one)) === null, `${engine} silent, reloaded: the window's own lock holds nothing up: the form is back with the words, no notice`, [await valueOf(one, 'Why'), await noticeOf(one)]);
    // Loaded again somewhere else: the form is gone with the page it was on. WebKit takes the lock of a page that goes
    // and still runs its script, which must ask for nothing: the next page would hold it, with no form to let it go.
    await openAt(one, server.base, '/notebook', '.nb__count');
    await sleep(700);
    const left = await one.evaluate(async () => (await navigator.locks.query()).held.filter((lock) => lock.name === 'sprinkles-edit').length);
    check(left === 0, `${engine} silent, loaded again elsewhere: the page that went leaves no place held`, left);
    await button(one, 'New recipe').click();
    const name = one.locator('form[aria-label="New recipe"]');
    await until(async () => (await name.count()) === 1 || (await noticeOf(one)) !== null, 3000);
    await sleep(200);
    check((await name.count()) === 1 && (await noticeOf(one)) === null, `${engine} silent, and a press in that same window opens, with no notice`, [await name.count(), await noticeOf(one)]);
    if (await name.count()) await name.getByRole('button', { name: 'Cancel', exact: true }).click();
    await plainPress(engine, 'the holder loaded again elsewhere', two, 'typed before reloading');
  } finally {
    await server.close();
  }
}

async function crashed(engine, context) {
  const server = await serve(PLAIN);
  try {
    const [one, two] = await typedIn(context, server, 'typed before the crash');
    const cdp = await context.newCDPSession(one);
    const gone = one.waitForEvent('crash');
    cdp.send('Page.crash').catch(() => {});
    await gone;
    await plainPress(engine, 'the holder crashed', two, 'typed before the crash');
  } finally {
    await server.close();
  }
}

// The page's own task runs for `ms`, from a task after this call.
const hang = (page, ms) => page.evaluate((time) => {
  window.woke = false;
  setTimeout(() => {
    const end = Date.now() + time;
    while (Date.now() < end);
    window.woke = true;
  }, 30);
}, ms);

// Window 1 does not answer: window 2 takes the place, and window 1 wakes to find it gone.
async function takenFrom(engine, how, context, sleeps, wakes) {
  const server = await serve(PLAIN);
  try {
    const before = 'typed before it slept';
    const after = `${before} and typed in two.`;
    const [one, two] = await typedIn(context, server, before);
    await sleeps(one);
    await button(two, 'Next version').click();
    await until(async () => (await noticeOf(two)) === USED);
    check((await noticeOf(two)) === USED && same(await actsOf(two), ['Cancel', 'Use it here']) && !(await hasForm(two)), `${engine} silent, ${how}: a press gets the notice with Use it here`, [await noticeOf(two), await hasForm(two)]);
    const pressed = Date.now();
    await button(two, 'Use it here').click();
    await until(async () => (await valueOf(two, 'Why')) === before, 4000);
    const took = Date.now() - pressed;
    console.log(`INFO ${engine} silent, ${how}: Use it here opened the form in ${took} ms`);
    check((await valueOf(two, 'Why')) === before && took < 2000, `${engine} silent, ${how}: Use it here opens the form with the words in under 2 s`, [await valueOf(two, 'Why'), took]);
    // End moves no caret on the Mac.
    await field(two, 'Why').evaluate((element) => {
      element.focus();
      element.setSelectionRange(element.value.length, element.value.length);
    });
    await two.keyboard.type(' and typed in two.');
    await until(async () => (await draftRow(two))?.payload.reason === after);
    const row = await draftRow(two);
    await wakes(one);
    await until(async () => !(await hasForm(one)) && (await noticeOf(one)) === LOST_DRAFT);
    check(!(await hasForm(one)) && (await noticeOf(one)) === LOST_DRAFT, `${engine} silent, ${how}: window 1 wakes with its form closed and "${LOST_DRAFT}"`, [await hasForm(one), await noticeOf(one)]);
    await sleep(700);
    check(row?.payload.reason === after && same(await draftRow(two), row) && (await valueOf(two, 'Why')) === after, `${engine} silent, ${how}: the stored row is window 2's`, [row, await draftRow(two)]);
  } finally {
    await server.close();
  }
}

async function hung(engine, context) {
  await takenFrom(engine, 'the holder hung for 4 s', context, (one) => hang(one, 4000), (one) => until(() => one.evaluate(() => window.woke === true)));
}

async function frozen(engine, context) {
  let cdp;
  await takenFrom(engine, 'the holder frozen', context, async (one) => {
    cdp = await context.newCDPSession(one);
    await cdp.send('Page.enable');
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  }, () => cdp.send('Page.setWebLifecycleState', { state: 'active' }));
}

// The window that presses hangs from the task after its press, longer than the second a silent lock manager is given.
// The refusal that came meanwhile must still be heard first: never two forms.
const pressing = (name, at, ready, formOf) => {
  const scene = async (engine, context) => {
    const server = await serve(PLAIN);
    try {
      const one = await context.newPage();
      const two = await context.newPage();
      await go(one, server.base, V2);
      await openAt(two, server.base, at, ready);
      const twice = [];
      const stuck = [];
      for (let i = 0; i < 10; i += 1) {
        await button(one, 'Next version').click();
        await field(one, 'Why').fill(`round ${i}`);
        await sleep(100);
        await two.evaluate((words) => {
          window.woke = false;
          [...document.querySelectorAll('button')].find((found) => found.textContent.trim() === words).click();
          setTimeout(() => {
            const end = Date.now() + 1500;
            while (Date.now() < end);
            window.woke = true;
          }, 0);
        }, name);
        await until(() => two.evaluate(() => window.woke === true));
        await until(async () => (await noticeOf(two)) === USED, 3000);
        await sleep(300);
        const seen = [await hasForm(one), await formOf(two).count(), await noticeOf(two)];
        if (!(seen[0] && seen[1] === 0 && seen[2] === USED)) twice.push({ i, seen, one: await noticeOf(one) });
        if (seen[2] === USED) await button(two, 'Use it here').click();
        const opened = await until(async () => (await formOf(two).count()) === 1 && !(await hasForm(one)), 3000);
        if (!opened) stuck.push({ i, one: await hasForm(one), two: await formOf(two).count(), notice: await noticeOf(two) });
        if (await formOf(two).count()) await formOf(two).getByRole('button', { name: 'Cancel', exact: true }).click();
        await until(async () => (await formOf(two).count()) === 0);
        if (await noticeOf(one)) await one.locator('.sc-ask button').first().click();
        if (await hasForm(one)) await nextForm(one).getByRole('button', { name: 'Cancel', exact: true }).click();
      }
      check(twice.length === 0, `${engine} silent, the window that presses ${name} hung for 1.5 s, 10 times: never two forms once it answers again, and the notice stands`, twice);
      check(stuck.length === 0, `${engine} silent, its Use it here then opens ${name}, 10 times`, stuck);
    } finally {
      await server.close();
    }
  };
  Object.defineProperty(scene, 'name', { value: `pressing ${name}` });
  return scene;
};
const PRESSING = [
  pressing('Next version', V2, '.notebook-recipe__name', nextForm),
  pressing('Rename', V2, '.notebook-recipe__name', (page) => page.locator('.notebook-recipe__form')),
  pressing('New recipe', '/notebook', '.nb__count', (page) => page.locator('form[aria-label="New recipe"]')),
];

// Locks that never answer: every form still opens, and again after its Cancel.
async function unanswered(engine, context) {
  await context.addInitScript(() => {
    const never = () => new Promise(() => {});
    Object.defineProperty(Navigator.prototype, 'locks', { configurable: true, get: () => ({ request: never, query: never }) });
  });
  const server = await serve(PLAIN);
  try {
    const page = await context.newPage();
    await go(page, server.base, V2);
    const answered = await page.evaluate(() => Promise.race([navigator.locks.query().then(() => true), new Promise((resolve) => setTimeout(() => resolve(false), 1500))]));
    check(answered === false, `${engine} silent, locks that never answer are in place`, answered);
    for (const [name, at, ready, form] of [
      ['Next version', V2, '.notebook-recipe__name', 'form[aria-label="Next version"]'],
      ['Rename', V2, '.notebook-recipe__name', '.notebook-recipe__form'],
      ['New recipe', '/notebook', '.nb__count', 'form[aria-label="New recipe"]'],
    ]) {
      await openAt(page, server.base, at, ready);
      for (const round of ['', ' again after Cancel']) {
        const pressed = Date.now();
        await button(page, name).click();
        const came = await until(async () => (await page.locator(form).count()) === 1, 3000);
        const took = Date.now() - pressed;
        check(came && took <= 3000 && (await noticeOf(page)) === null, `${engine} silent, locks that never answer: ${name} opens within 3 s${round}`, [came, took, await noticeOf(page)]);
        if (came) await page.locator(form).getByRole('button', { name: 'Cancel', exact: true }).click();
        await until(async () => (await page.locator(form).count()) === 0);
      }
    }
  } finally {
    await server.close();
  }
}

// Away to another site and Back, in a Chrome whose back/forward cache is on. It may load the page afresh or bring it
// back from its cache, and each is checked for what it shows.
async function away(engine, context) {
  await context.addInitScript(() => addEventListener('pageshow', (event) => { window.persisted = event.persisted; }));
  const server = await serve(PLAIN);
  try {
    const words = 'typed before leaving';
    const [one, two] = await typedIn(context, server, words);
    await openAt(one, server.base.replace('127.0.0.1', 'localhost'), '/privacy', 'h1');
    await one.evaluate(() => history.back());
    await until(async () => (await valueOf(one, 'Why')) === words, 10000);
    await sleep(1000);
    const cached = await one.evaluate(() => window.persisted);
    const how = cached ? 'brought back from the cache' : 'loaded afresh';
    console.log(`INFO ${engine} silent, away and Back: Chrome ${how}`);
    check((await valueOf(one, 'Why')) === words, `${engine} silent, away and Back (${how}): the form with the words`, await valueOf(one, 'Why'));
    check((await status(one)) === (cached ? '' : KEPT), `${engine} silent, away and Back (${how}): ${cached ? 'nothing is said' : `"${KEPT}"`}`, await status(one));
    check((await noticeOf(one)) === null, `${engine} silent, away and Back: no notice with buttons`, await noticeOf(one));
    await button(two, 'Next version').click();
    await until(async () => (await noticeOf(two)) === USED);
    check((await noticeOf(two)) === USED && !(await hasForm(two)), `${engine} silent, away and Back: a press in window 2 then gets the notice`, [await noticeOf(two), await hasForm(two)]);
  } finally {
    await server.close();
  }
}

// Scene `reads`, on the central build: two windows of one device.
async function reads(engine, context, entry) {
  const one = await context.newPage();
  await joinDevice(one, `${entry.base}/notebook`);
  await one.waitForSelector('.shell', { timeout: 30000 });
  const two = await context.newPage();
  await openRecipe(one, entry.base, 'coconut', 'coconut-v2');
  await openAt(two, entry.base, '/', '.shell__tools');

  // What an Import can bring a new batch is a tasting problem: the four core scales are fixed.
  const [download] = await Promise.all([two.waitForEvent('download'), button(two, 'Export').click()]);
  const file = JSON.parse(readFileSync(await download.path(), 'utf8'));
  file.problems.push({ id: 'probe-burn', name: PROBLEM, order: 9 });
  await two.locator('input.shell__file-input').setInputFiles({ name: 'sprinkles-store.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  const imported = () => two.evaluate(() => document.querySelector('.shell__import-errors-title')?.textContent ?? null);
  await until(async () => (await imported()) === 'File imported');
  check((await imported()) === 'File imported', `${engine} reads: window 2 imports a tasting problem`, await imported());
  await sleep(500);
  await one.getByRole('button', { name: /^Record (batch|another)$/ }).first().click();
  // The problems come with the tasting.
  await button(one, 'Add tasting').click();
  const problem = button(one, PROBLEM);
  await until(async () => (await problem.count()) > 0);
  check((await problem.count()) > 0, `${engine} reads: the batch form window 1 opens next has it`, await problem.count());
  await button(one, 'Cancel').click();

  const heard = async (page, name) => until(async () => (await page.locator('main').textContent()).includes(name));
  await one.locator('a[href="/"]').first().click();
  await one.waitForSelector('main');
  await openRecipe(two, entry.base, 'coconut', 'coconut-v2');
  await renameRecipe(two, 'Coconut in window two');
  check(await heard(one, 'Coconut in window two'), `${engine} reads: Home in window 1 shows a rename made in window 2`, (await one.locator('main').textContent()).slice(0, 300));

  // Clear beside another window's form: something set aside, put there as the sync leaves it.
  await one.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('sprinkles');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const base = open.result;
      const tx = base.transaction('syncNotes', 'readwrite');
      tx.objectStore('syncNotes').put({ key: 'setAside:recipes:probe-aside', kind: 'setAside', tbl: 'recipes', id: 'probe-aside', problems: [], incoming: { rev: 1, seq: 1, body: { id: 'probe-aside', name: 'Set aside probe' } }, cleared: false, createdAt: Date.now() });
      tx.oncomplete = () => { base.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  const note = () => rowOf(two, 'syncNotes', 'setAside:recipes:probe-aside');
  await goThisDevice(two);
  const clear = two.getByRole('button', { name: 'Clear', exact: true });
  await until(async () => (await clear.count()) === 1);
  await openRecipe(one, entry.base, 'coconut', 'coconut-v2');
  await button(one, 'Next version').click();
  await until(() => hasForm(one));
  await sleep(200);
  await clear.click();
  await until(async () => (await noticeOf(two)) === USED);
  await sleep(300);
  check((await noticeOf(two)) === USED && (await clear.count()) === 1 && (await note())?.cleared === false, `${engine} reads: Clear beside another window's form clears nothing and gives the notice`, [await noticeOf(two), await clear.count(), await note()]);
  await button(two, 'Use it here').click();
  await until(async () => (await clear.count()) === 0 && (await noticeOf(one)) !== null);
  await sleep(300);
  check((await clear.count()) === 0 && (await note())?.cleared === true && !(await hasForm(one)) && (await focusOn(two)) !== 'body', `${engine} reads: its Use it here clears the row, closes the other form and leaves focus on the page`, [await clear.count(), await note(), await hasForm(one), await focusOn(two)]);

  // Signed out. A page load would be answered by the sign-in address, so both windows move within the app.
  await two.goBack();
  await two.waitForSelector('.notebook-recipe__name');
  await restartEntry(entry, { DEV_SIGNED_OUT: 1 });
  await one.locator('a[href="/"]').first().click();
  await renameRecipe(two, 'Coconut, signed out');
  const bar = () => two.locator('.shell .sc-status').textContent();
  await until(async () => (await bar()).includes('Sign in again'), 30000);
  check((await bar()).includes('Sign in again'), `${engine} reads: the device is signed out`, await bar());
  check(await heard(one, 'Coconut, signed out'), `${engine} reads: and Home in window 1 still shows a rename made in window 2`, (await one.locator('main').textContent()).slice(0, 300));
}

const DESK = { viewport: { width: 1366, height: 1024 }, hasTouch: true, serviceWorkers: 'block' };
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]];
// Only one start at a time: two wranglers started together can take one port, and applying the migrations blocks.
const entries = {};

// Each scene in a context of its own, at the same time.
async function run(engine, type, options, scenes) {
  const browser = await type.launch(options);
  try {
    await Promise.all(scenes.map(async (scene) => {
      const context = await browser.newContext(DESK);
      context.setDefaultTimeout(8000);
      const errors = [];
      context.on('weberror', (event) => errors.push(String(event.error())));
      try {
        await scene(engine, context, entries[engine]);
      } catch (error) {
        check(false, `${engine} the probe threw in ${scene.name}`, String(error?.message ?? error).slice(0, 500));
      } finally {
        check(errors.length === 0, `${engine} no page error in ${scene.name}`, errors);
        await context.close();
      }
    }));
  } finally {
    await browser.close();
  }
}

const started = Date.now();
try {
  for (const [engine] of ENGINES) entries[engine] = await startEntry(`17.1-${engine}-${process.pid}`, CENTRAL, await freePort());
  // Alone and first: WebKit runs the script of a page that goes on a quiet machine, and often not on a busy one.
  for (const [engine, type, options] of ENGINES) await run(engine, type, options, [reloaded]).catch((error) => check(false, `${engine} the probe threw`, String(error?.message ?? error).slice(0, 500)));
  await Promise.all(ENGINES.flatMap(([engine, type, options]) => {
    const chrome = engine === 'chrome';
    const groups = [
      [options, [swap, forms, renaming, editors, importing, reads, closed, ...(chrome ? [crashed] : []), unanswered, ...(OLD ? [old] : [])]],
      // Windows that are hung get a browser of their own.
      [options, [hung, ...(chrome ? [frozen] : []), ...PRESSING]],
      // Playwright turns Chrome's back/forward cache off unless its flag is left out.
      ...(chrome ? [[{ ...options, ignoreDefaultArgs: ['--disable-back-forward-cache'] }, [away]]] : []),
    ];
    return groups.map(([launch, scenes]) => run(engine, type, launch, scenes).catch((error) => check(false, `${engine} the probe threw`, String(error?.message ?? error).slice(0, 500))));
  }));
} catch (error) {
  check(false, 'the probe threw', String(error?.message ?? error).slice(0, 500));
} finally {
  for (const entry of Object.values(entries)) await stopEntry(entry).catch((error) => check(false, 'an entry did not stop', String(error?.message ?? error)));
}
console.log(`INFO ${Math.round((Date.now() - started) / 1000)} s`);
console.log(failed === 0 ? `PROBE PASS ${passed} checks` : `PROBE FAIL ${failed} lines, ${passed} passed`);
process.exit(failed === 0 ? 0 : 1);
