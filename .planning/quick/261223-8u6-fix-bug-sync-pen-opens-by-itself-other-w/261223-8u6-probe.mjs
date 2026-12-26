// 261223-8u6: bug-sync-pen-opens-by-itself-other-window, walked with two real windows of one device and a second
// device. Device A has window 1 (reads the page) and window 2 (types in a pen); device B renames recipes and saves
// versions. The site, the devices and the page helpers are the phase 17 walk's (17-sync-walk.mjs), imported and not
// changed: a local dev entry on a free 127.0.0.1 port with a local D1, seeded recipes and made-up words.
//
// Lines: S1 is the bug (fails on a build without the fix), KEEP is what must stay as it was (passes on both builds),
// INFO is a reading and no check: loss 2's times, and the neighbours R1 (the version opened afresh beside an open
// pen) and R2 (a pen opened by hand in window 1 while window 2's draft stands), which this task does not change.
//
// Usage from the repo root, about five minutes an engine, one engine at a time. PROBE_DIST is a scratch build made
// with SPRINKLES_CENTRAL=on, never app/dist; TMPDIR keeps the walk's scratch sites in a folder of the caller's.
//   TMPDIR=<scratch> PROBE_DIST=<scratch build> WRANGLER=app/node_modules/.bin/wrangler \
//     node .planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w/261223-8u6-probe.mjs --engine=webkit|chrome
// It ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
//
// The engines are Playwright WebKit and the installed Google Chrome on the Mac. Nothing here is device-verified.
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { DIST, check, fail, freePort, goThisDevice, joinPair, nudge, openPen, openRecipe, poll, readDb, readNotice, readBar, recipeName, renameRecipe, saveOverWithGrams, sleep, startEntry, stopEntry, tally, waitBar } = walk;
const ONLY = process.argv.slice(2).find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].filter(([name]) => !ONLY || ONLY === name);

const R = 'standard-base';
const V = 'standard-base-v2';
const KEPT = 'Draft kept. Cancel discards it.';
const UPDATED = 'Updated from another device.';
const WHY = 'textarea[aria-label="Why"]';
// Milliseconds from the last key in window 2 to the act that reads window 1 again; the debounce is 250.
const OFFSETS = [0, 40, 80, 120, 160];

const draftOf = async (page, versionId) => ((await readDb(page, ['drafts'])).stores.drafts ?? []).find((row) => row.versionId === versionId) ?? null;
// A pen's Cancel: the notice about another window (17.1) has a Cancel of its own.
const cancels = (page) => page.getByRole('button', { name: 'Cancel', exact: true }).and(page.locator(':not(.sc-ask *)'));
const cancelButton = (page) => cancels(page).first();
const penIsOpen = async (page) => (await cancels(page).count()) > 0;
// What a window says: the page's sentence, and the notice with buttons about another window.
const said = async (page) => [await readNotice(page), await page.evaluate(() => document.querySelector('.sc-ask__words')?.textContent ?? '')].filter(Boolean).join(' | ');
const pathOf = (page) => page.evaluate(() => location.pathname);
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

// The four pens: how window 2 opens each and types in it, and the field its words stand in.
const PENS = {
  plan: { recipe: R, version: V, open: async (page, base) => { await openPen(page, base, R, V); return page.locator(WHY); } },
  record: { recipe: R, version: V, open: async (page, base) => {
    await openRecipe(page, base, R, V);
    await page.getByRole('button', { name: 'Record batch', exact: true }).click();
    return page.getByLabel('At the machine', { exact: true });
  } },
  tasting: { recipe: 'coconut', version: 'coconut-v2', batch: 'coconut-v2-batch-01', open: async (page, base) => {
    await page.goto(`${base}/notebook/coconut/coconut-v2/batch/coconut-v2-batch-01`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Correct', exact: true }).click();
    await page.getByRole('button', { name: 'Add tasting', exact: true }).first().click();
    return page.getByLabel('How did it turn out?', { exact: true });
  } },
  amend: { recipe: 'pineapple', version: 'pineapple-v1', batch: 'pineapple-v1-batch-01', open: async (page, base) => {
    await page.goto(`${base}/notebook/pineapple/pineapple-v1/batch/pineapple-v1-batch-01`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Correct', exact: true }).click();
    return page.getByLabel('At the machine', { exact: true });
  } },
};

async function typed(field, words) {
  await field.waitFor({ state: 'visible', timeout: 15000 });
  await field.fill(words);
  await sleep(700);
}

let serial = 0;

// B renames the recipe only once device A's own changes are sent and B shows them, so no clash is made: a kept copy
// would put "1 thing to look at" on the bar in place of the words the KEEP lines read.
async function renameOnB({ w1, b, base }, name, pen) {
  await waitBar(w1, 'Up to date', 20000);
  const current = await recipeName(w1);
  await openRecipe(b.page, base, pen.recipe, pen.version);
  await nudge(b.page);
  await poll(() => recipeName(b.page), (shown) => shown === current, 20000, 100);
  await renameRecipe(b.page, name);
  await waitBar(b.page, 'Up to date', 20000);
}

const TRIGGERS = {
  'rename in window 2': async ({ w2 }, name) => renameRecipe(w2, name),
  "another device's rename": async (ctx, name, pen) => {
    await renameOnB(ctx, name, pen);
    await nudge(ctx.w1);
  },
};

async function closeAnyPen(page) {
  if (await penIsOpen(page)) { await cancelButton(page).click(); await sleep(400); }
}

// S1: window 1 reads, window 2 types, the trigger re-reads window 1.
async function regression(ctx, kind, triggerName) {
  const { tag, w1, w2, base } = ctx;
  const pen = PENS[kind];
  const what = `S1 ${kind}, ${triggerName}:`;
  await openRecipe(w1, base, pen.recipe, pen.version);
  await sleep(400);
  const field = await pen.open(w2, base);
  const words = `typed in window 2, ${(serial += 1)}`;
  await typed(field, words);
  const kept = await draftOf(w2, pen.version);
  const pathBefore = await pathOf(w1);
  const name = `Read again ${serial}`;
  await TRIGGERS[triggerName](ctx, name, pen);
  const reread = await poll(() => recipeName(w1), (shown) => shown === name, 20000, 50);
  check(kept !== null && reread.ok, tag(`${what} (set-up) the draft is kept and window 1 is read again`), JSON.stringify(reread.value));
  const notices = [];
  for (let i = 0; i < 15; i += 1) { notices.push(await readNotice(w1)); await sleep(100); }
  check(!(await penIsOpen(w1)), tag(`${what} no pen opens in window 1`));
  check((await pathOf(w1)) === pathBefore, tag(`${what} window 1 keeps its address`), await pathOf(w1));
  const expected = triggerName === 'rename in window 2' ? '' : UPDATED;
  check(!notices.includes(KEPT) && notices.includes(expected), tag(`${what} the notice is ${expected === '' ? 'empty' : `"${expected}"`}`), JSON.stringify([...new Set(notices)]));
  check(same(await draftOf(w1, pen.version), kept), tag(`${what} the drafts row is as window 2 wrote it`));
  if (await penIsOpen(w1)) await cancelButton(w1).click();
  await sleep(600);
  await w2.reload({ waitUntil: 'load' });
  const back = await poll(() => field.inputValue({ timeout: 500 }), (value) => value === words, 6000, 200);
  check(back.ok, tag(`${what} loss 1, window 2 reloaded has its words`), JSON.stringify(back.value));
  await closeAnyPen(w2);
  await closeAnyPen(w1);
}

const NARROW = { width: 393, height: 852 };
const draftLine = (page) => page.evaluate(() => document.querySelector('.notebook-version__draft')?.textContent ?? null);
const recordAct = (page) => page.evaluate(() => document.querySelector('.notebook-version__acts .notebook-action')?.textContent.trim() ?? null);

// S1 below 724: a window that holds window 2's plan shut, then window 2 cancels the plan and types in another pen.
async function narrowReplaced(ctx, kind) {
  const { tag, w2, base, context } = ctx;
  const pen = PENS[kind];
  const what = `S1 below 724, a held plan replaced by a ${kind} draft:`;
  await openPen(w2, base, pen.recipe, pen.version);
  await typed(w2.locator(WHY), 'a plan first');
  const narrow = await context.newPage();
  await narrow.setViewportSize(NARROW);
  await openRecipe(narrow, base, pen.recipe, pen.version);
  const held = await poll(() => draftLine(narrow), (line) => line !== null, 6000, 100);
  await cancelButton(w2).click();
  await sleep(500);
  await typed(await pen.open(w2, base), `typed in window 2, ${(serial += 1)}`);
  const kept = await draftOf(w2, pen.version);
  const pathBefore = await pathOf(narrow);
  const name = `Read again ${serial}`;
  await renameRecipe(w2, name);
  const reread = await poll(() => recipeName(narrow), (shown) => shown === name, 20000, 50);
  await sleep(1500);
  check(held.ok && kept?.kind === (kind === 'record' ? 'record' : 'amend') && reread.ok, tag(`${what} (set-up) the plan was held, the ${kind} draft is kept and the narrow window is read again`), JSON.stringify([held.value, kept?.kind, reread.value]));
  check(!(await penIsOpen(narrow)), tag(`${what} no pen opens in the narrow window`));
  check((await pathOf(narrow)) === pathBefore, tag(`${what} the narrow window keeps its address`), await pathOf(narrow));
  check(same(await draftOf(w2, pen.version), kept), tag(`${what} the drafts row is as window 2 wrote it`));
  await narrow.close();
  await closeAnyPen(w2);
}

// S1, loss 2: the last key in window 2 falls a set time before the act that makes window 1 read again.
async function sweep(ctx, triggerName) {
  const { tag, w1, w2, base } = ctx;
  let older = 0; let gone = 0; const seen = [];
  for (const offset of OFFSETS) {
    await openRecipe(w1, base, R, V); await sleep(300);
    const field = await PENS.plan.open(w2, base);
    await typed(field, 'older words');
    const name = `Sweep ${(serial += 1)}`;
    let act;
    if (triggerName === 'rename in window 2') {
      await w2.getByRole('button', { name: 'Rename', exact: true }).click();
      await w2.getByLabel('Recipe name', { exact: true }).fill(name);
      const save = w2.locator('.notebook-recipe__form').getByRole('button', { name: 'Save', exact: true });
      act = () => save.click();
    } else {
      await renameOnB(ctx, name, PENS.plan);
      act = () => nudge(w1);
    }
    await w1.evaluate((want) => {
      window.__reread = null;
      new MutationObserver(() => {
        if (window.__reread === null && document.querySelector('.notebook-recipe__name')?.textContent === want) window.__reread = Date.now();
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }, name);
    await field.press('End');
    await w2.keyboard.type(' newer', { delay: 5 });
    const lastKey = Date.now();
    await sleep(offset);
    await act();
    await poll(() => recipeName(w1), (shown) => shown === name, 20000, 20);
    await sleep(1500);
    const store = (await draftOf(w1, V))?.payload;
    const inStore = store ? Object.values(store).find((value) => typeof value === 'string' && value.includes('older words')) ?? null : null;
    const measured = (await w1.evaluate(() => window.__reread)) - lastKey;
    if (inStore !== 'older words newer') older += 1;
    await w2.reload({ waitUntil: 'load' });
    const back = await poll(() => field.inputValue({ timeout: 500 }), (value) => value === 'older words newer', 4000, 200);
    if (!back.ok) gone += 1;
    seen.push(`${measured} ms: ${inStore}`);
    await closeAnyPen(w2); await closeAnyPen(w1);
  }
  console.log(`INFO ${tag(`S1 loss 2, ${triggerName}: last key to re-read, words in the store: ${seen.join(' | ')}`)}`);
  check(older === 0 && gone === 0, tag(`S1 loss 2, ${triggerName}: the newest words stay in the store and after a reload, ${OFFSETS.length} offsets`), `store older ${older}, reload older ${gone}`);
}

// What the fix must leave alone, at full width.
async function keeps(ctx) {
  const { tag, w1, b, base, context } = ctx;
  let { w2 } = ctx;
  // a reload and a reopened tab
  let field = await PENS.plan.open(w1, base);
  await typed(field, 'its own words');
  await w1.reload({ waitUntil: 'load' });
  const notice = await poll(() => readNotice(w1), (text) => text === KEPT, 6000, 50);
  check(notice.ok && (await field.inputValue()) === 'its own words', tag(`KEEP a reload opens the window's own draft with "${KEPT}"`), JSON.stringify(notice.value));
  const again = await context.newPage();
  await w1.goto('about:blank');
  await openRecipe(again, base, R, V);
  const noticeAgain = await poll(() => readNotice(again), (text) => text === KEPT, 6000, 50);
  check(noticeAgain.ok && (await again.locator(WHY).inputValue()) === 'its own words', tag('KEEP a tab opened again opens the draft with the notice'), JSON.stringify(noticeAgain.value));
  await cancelButton(again).click(); await sleep(400); await again.close();

  // a change held for window 2's empty pen lands in window 1 when window 2 closes
  await openRecipe(w1, base, R, V);
  await PENS.plan.open(w2, base);
  await saveOverWithGrams(b.page, base, 71); await waitBar(b.page, 'Up to date', 20000);
  await nudge(w1);
  check((await waitBar(w1, '1 change not shown', 15000)).ok, tag('KEEP a change to the version waits behind the pen open in window 2'), JSON.stringify(await readBar(w1)));
  const sucrose = (page) => page.evaluate(() => [...document.querySelectorAll('tr, li')].filter((row) => /Sucrose/.test(row.textContent)).map((row) => row.textContent.replace(/\s+/g, ' ').trim())[0] ?? '');
  await w2.close();
  const lands = await poll(() => sucrose(w1), (text) => /71\s*g/.test(text), 15000);
  check(lands.ok && !(await penIsOpen(w1)), tag('KEEP closing window 2 lets it into window 1, and no pen opens there'), lands.value);

  // a draft left by a closed window 2: Go to draft opens it, Cancel lets the held change in
  w2 = await context.newPage(); ctx.w2 = w2;
  field = await PENS.plan.open(w2, base);
  await typed(field, 'left by window 2');
  await saveOverWithGrams(b.page, base, 75); await waitBar(b.page, 'Up to date', 20000);
  await nudge(w1);
  await waitBar(w1, '1 change not shown', 15000);
  await w2.close();
  await sleep(1000);
  check(!(await penIsOpen(w1)) && (await waitBar(w1, '1 change not shown', 3000)).ok, tag('KEEP window 2 closed with typed words: the hold stands and no pen opens in window 1'), JSON.stringify(await readBar(w1)));
  await goThisDevice(w1);
  await w1.getByRole('link', { name: 'Go to draft', exact: true }).click();
  const back = await poll(() => w1.locator(WHY).inputValue({ timeout: 500 }), (value) => value === 'left by window 2', 10000, 100);
  check(back.ok, tag('KEEP Go to draft opens the draft'), JSON.stringify(back.value));
  await cancelButton(w1).click();
  const after = await poll(() => sucrose(w1), (text) => /75\s*g/.test(text), 15000);
  check(after.ok && !(await penIsOpen(w1)), tag('KEEP after Cancel the held change shows and the pen stays closed'), after.value);
  w2 = await context.newPage(); ctx.w2 = w2;
}

// Below 724 a re-read picks up window 2's plan and holds it shut, and widening opens it, as before the fix.
async function keepsNarrow(ctx) {
  const { tag, w2, base, context } = ctx;
  const narrow = await context.newPage();
  await narrow.setViewportSize(NARROW);
  await openRecipe(narrow, base, R, V); await sleep(400);
  const before = [await draftLine(narrow), await recordAct(narrow)];
  await typed(await PENS.plan.open(w2, base), 'window 2 plan');
  const name = `Narrow ${(serial += 1)}`;
  await renameRecipe(w2, name);
  await poll(() => recipeName(narrow), (shown) => shown === name, 15000, 50);
  await sleep(1000);
  const after = [await draftLine(narrow), await recordAct(narrow)];
  check(before[0] === null && before[1] !== null && after[0] !== null && after[1] === null && !(await penIsOpen(narrow)), tag('KEEP below 724 a page read again holds a plan draft shut and offers no record act'), JSON.stringify([before, after]));
  // 261223-rsk: a version's pen opens in one window at a time, so window 2 goes first and leaves its words kept.
  await w2.goto('about:blank');
  await narrow.setViewportSize({ width: 1366, height: 1024 });
  const opened = await poll(() => narrow.locator(WHY).inputValue({ timeout: 500 }), (value) => value === 'window 2 plan', 8000, 100);
  check(opened.ok, tag('KEEP widening that window opens the held plan'), JSON.stringify(opened.value));
  await closeAnyPen(narrow);
  await narrow.close();
}

// The neighbours, read and not checked.
async function info(ctx) {
  const { tag, w1, w2, base } = ctx;
  const words = async (page) => { const row = (await draftOf(page, V))?.payload; return row ? row.why ?? row.reason ?? JSON.stringify(row).slice(0, 120) : null; };
  // R1: the version opened afresh in window 1 while window 2 has its pen open (D-15)
  let field = await PENS.plan.open(w2, base);
  await typed(field, 'neighbour older');
  await openRecipe(w1, base, R, V);
  const opened = await poll(() => penIsOpen(w1), Boolean, 3000, 20);
  await field.press('End'); await w2.keyboard.type(' newer', { delay: 5 });
  await sleep(1200);
  console.log(`INFO ${tag(`R1 opened afresh beside an open pen: pen opened ${opened.ok}, notice ${JSON.stringify(await said(w1))}, window 2 shows ${JSON.stringify(await field.inputValue())}, store ${JSON.stringify(await words(w1))}`)}`);
  if (await penIsOpen(w1)) await cancelButton(w1).click();
  await sleep(600);
  console.log(`INFO ${tag(`R1 after Cancel in window 1: store ${JSON.stringify(await words(w1))}`)}`);
  await closeAnyPen(w2);
  // R2: a pen opened by hand in window 1 while window 2's draft stands
  await openRecipe(w1, base, R, V); await sleep(400);
  field = await PENS.plan.open(w2, base);
  await typed(field, 'window 2 words');
  await w1.getByRole('button', { name: 'Next version', exact: true }).click();
  await sleep(500);
  // 261223-rsk: the press opens no pen while window 2 has one, so there is nothing to type in or cancel here.
  console.log(`INFO ${tag(`R2 Next version pressed in window 1: pen opened ${await penIsOpen(w1)}, notice ${JSON.stringify(await said(w1))}, store ${JSON.stringify(await words(w1))}`)}`);
  // The notice is put away by its own Cancel.
  if (await w1.locator('.sc-ask').count()) await w1.locator('.sc-ask button').first().click();
  await closeAnyPen(w1);
  await closeAnyPen(w2);
}

for (const [engine, launcher, options] of ENGINES) {
  const tag = (line) => `${engine} ${line}`;
  let entry = null; let browser = null;
  try {
    entry = await startEntry(`8u6-${engine}`, DIST, await freePort());
    browser = await launcher.launch(options);
    const { a, b } = await joinPair(browser, entry.base);
    const ctx = { tag, base: entry.base, context: a.context, b, w1: a.page, w2: await a.context.newPage() };
    const kinds = Object.keys(PENS);
    for (const triggerName of Object.keys(TRIGGERS)) for (const kind of kinds) await regression(ctx, kind, triggerName);
    for (const kind of ['record', 'amend']) await narrowReplaced(ctx, kind);
    for (const triggerName of Object.keys(TRIGGERS)) await sweep(ctx, triggerName);
    await keeps(ctx);
    await keepsNarrow(ctx);
    await info(ctx);
  } catch (error) {
    fail(tag(`probe threw: ${error.stack ?? error.message}`));
  } finally {
    await browser?.close().catch(() => {});
    if (entry) await stopEntry(entry).catch((error) => fail(tag(error.message)));
  }
}
const { passes, failures } = tally();
console.log(failures === 0 ? `PROBE PASS ${passes} checks` : `PROBE FAIL ${failures} lines, ${passes} passed`);
process.exit(failures === 0 ? 0 : 1);
