// 261223-rsk: one draft per version. Walked with two windows of one device (two pages of one context) and a second
// device. Window 1 is the one that presses, window 2 the one that kept words or has a pen open. The site, the devices and
// the page helpers are the phase 17 walk's (17-sync-walk.mjs), imported and not changed: a local dev entry on a free
// 127.0.0.1 port with a local D1, seeded recipes and made-up words. The second batch and the editable first version are
// put into device A's own database by the probe, because the seed has neither.
//
// Lines: LOSS is words that were lost or not brought back, HOLD is a pen that must not open while another window has one
// (both fail on a build without the change), BOARD is the notice against the drawing's own measures, KEEP is what must
// stay as it was (passes on both builds), INFO is a reading and no check. STALE lines are the fix round's: a draft judged,
// or a pen opened, on records older than the store's, the Rename form's words, and Edit refused in place (they fail on a
// build of 40ca770e). WALK is the random walk of two windows.
//
// Since 17.1 one window of a browser can change things: a press beside another window's open form is answered by the
// notice with buttons (TR_Window, TR_Controls), not by "open in another tab".
//
// PROBE_PLAIN is a second scratch build, made without SPRINKLES_CENTRAL (the LAN preview's), served as plain files: there
// a page is never told of another window's save. Without it the plain step fails.
//
// Usage from the repo root, about seven minutes an engine, one engine at a time. PROBE_DIST is a scratch build made with
// SPRINKLES_CENTRAL=on, never app/dist; TMPDIR keeps the walk's scratch sites in a folder of the caller's; PROBE_SHOTS
// (optional) is a folder for the pictures to lay beside the boards.
//   TMPDIR=<scratch> PROBE_DIST=<scratch build> PROBE_PLAIN=<plain scratch build> WRANGLER=app/node_modules/.bin/wrangler \
//     node .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs --engine=webkit|chrome
// It ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
//
// The engines are Playwright WebKit and the installed Google Chrome on the Mac. Nothing here is device-verified.
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { DIST, check, fail, freePort, joinPair, nudge, poll, readDb, readNotice, recipeName, renameRecipe, sleep, startEntry, stopEntry, tally, waitBar } = walk;
const args = process.argv.slice(2);
const ONLY = args.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const PARTS = args.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',') ?? null;
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].filter(([name]) => !ONLY || ONLY === name);
const SHOTS = process.env.PROBE_SHOTS || null;
const HERE = path.dirname(new URL(import.meta.url).pathname);
const BOARDS = path.join(HERE, '../../canvas-generators');
const boardText = ['OD_Draft', 'OD_Other'].map((key) => readFileSync(path.join(BOARDS, `boards/${key}.dc.html`), 'utf8')).join('\n').replace(/&#39;|&apos;/g, "'");
const MEASURED = JSON.parse(readFileSync(path.join(BOARDS, 'onedraft-measure.json'), 'utf8'));
const askText = ['TR_Window', 'TR_Controls'].map((key) => readFileSync(path.join(BOARDS, `boards/${key}.dc.html`), 'utf8')).join('\n');
const ASKED = JSON.parse(readFileSync(path.join(BOARDS, 'threerules-measure.json'), 'utf8'));

const KEPT = 'Draft kept. Cancel discards it.';
const other = (kind, act) => `${kind} draft kept. Save or cancel it before ${act}.`;
const USED = 'Sprinkles is being used in another window. What is typed there is kept.';

const COCO = '/notebook/coconut/coconut-v2';
const X = `${COCO}/batch/coconut-v2-batch-01`;
const Y = `${COCO}/batch/coconut-v2-batch-02`;
const BASE2 = '/notebook/standard-base/standard-base-v2';
const EDITABLE = '/notebook/editable/editable-v1';
const WIDE = { width: 1366, height: 1024 };
const NARROW = { width: 393, height: 852 };
const WHY = 'textarea[aria-label="Why"]';
const MACHINE = 'textarea[aria-label="At the machine"]';
const NOTE = 'textarea[aria-label="How did it turn out?"]';
const EDIT_NAME = 'textarea[aria-label="Version name"]';

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const has = async (page, name) => (await page.getByRole('button', { name, exact: true }).count()) > 0;
// The notice with buttons has a Cancel of its own, which is no pen's.
const cancelButton = (page) => page.getByRole('button', { name: 'Cancel', exact: true }).and(page.locator(':not(.sc-ask *)'));
const penIsOpen = async (page) => (await cancelButton(page).count()) > 0;
const askWords = (page) => page.evaluate(() => document.querySelector('.sc-ask__words')?.textContent ?? null);
const askActs = (page) => page.evaluate(() => [...document.querySelectorAll('.sc-ask button')].map((one) => one.textContent).join(', '));
const askIs = (page) => poll(() => askWords(page), (text) => text === USED, 2500, 25);
const inAsk = (page) => page.evaluate(() => Boolean(document.activeElement?.closest('.sc-ask')));
const putAway = async (page) => { await page.locator('.sc-ask button').filter({ hasText: /^(Cancel|Close)$/ }).first().click(); await sleep(300); };
const useItHere = (page) => page.getByRole('button', { name: 'Use it here', exact: true }).click();
const pathOf = (page) => page.evaluate(() => location.pathname);
const draftOf = async (page, versionId) => ((await readDb(page, ['drafts'])).stores.drafts ?? []).find((row) => row.versionId === versionId) ?? null;
const wordsIn = (row) => (row ? (row.payload.reason || row.payload.atTheMachine || row.payload.tastingNote || row.payload.note || row.payload.versionName || JSON.stringify(row.payload)) : null);
const focusOf = (page) => page.evaluate(() => {
  const e = document.activeElement;
  if (!e || e === document.body) return 'BODY';
  return e.getAttribute('aria-label') || e.closest('label')?.querySelector('.pen-caption, .notebook-caption')?.textContent.trim() || e.textContent.trim().slice(0, 40);
});
const claimsHeld = (page) => page.evaluate(async () => (navigator.locks ? (await navigator.locks.query()).held.map((lock) => lock.name).filter((name) => name.startsWith('sprinkles-draft:')) : []));
const fieldValue = (page, selector) => page.locator(selector).first().inputValue({ timeout: 300 }).catch(() => null);

const go = async (page, base, to) => {
  await page.goto(base + to, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
  await sleep(350);
};
const away = async (page) => { await page.goto('about:blank'); await sleep(150); };
const cancel = async (page) => { if (await penIsOpen(page)) { await cancelButton(page).first().click(); await sleep(350); } };

// Rows put straight into the device's own database: a second batch of Coconut version 2, and a first version with no
// batch, so that Edit is offered.
const putRaw = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction(['recipes', 'versions', 'batches'], 'readwrite');
    const [recipes, versions, batches] = ['recipes', 'versions', 'batches'].map((name) => tx.objectStore(name));
    batches.get('coconut-v2-batch-01').onsuccess = (event) => {
      const batch = event.target.result;
      batches.put({ ...batch, id: 'coconut-v2-batch-02', churn: { ...batch.churn, churnDate: '2026-12-20', atTheMachine: 'the second batch' }, tasting: null });
    };
    recipes.get('olive-oil-ice-cream').onsuccess = (event) => recipes.put({ ...event.target.result, id: 'editable', name: 'Editable' });
    versions.get('olive-oil-ice-cream-v1').onsuccess = (event) => versions.put({ ...event.target.result, id: 'editable-v1', recipeId: 'editable', sheetCode: 'ZZZZ-2222' });
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  };
}));

// A pen by kind: where it opens, its button, and the field its words are typed in.
const PENS = {
  plan: { at: COCO, press: 'Next version', field: WHY },
  record: { at: COCO, press: 'Record another', field: MACHINE },
  correct: { at: X, press: 'Correct', field: MACHINE },
  correctY: { at: Y, press: 'Correct', field: MACHINE },
  tasting: { at: X, press: 'Record tasting', field: NOTE, narrow: true },
  tastingY: { at: Y, press: 'Record tasting', field: NOTE, narrow: true },
  edit: { at: EDITABLE, press: 'Edit', field: EDIT_NAME },
  planE: { at: EDITABLE, press: 'Next version', field: WHY },
};

let serial = 0;
async function openPenIn(page, base, kind) {
  const pen = PENS[kind];
  await page.setViewportSize(pen.narrow ? NARROW : WIDE);
  await go(page, base, pen.at);
  if (kind === 'tasting') {
    // The band's Record tasting acts on the newest batch, so batch 1's tasting is reached by Correct and Add tasting's
    // own button only; its opener is asked for the way the band asks, through the page's address and state.
    await page.evaluate((to) => { history.replaceState({ ...history.state, usr: { startTasting: true } }, '', to); }, pen.at);
    await page.reload({ waitUntil: 'load' });
  } else {
    await button(page, pen.press).click();
  }
  await page.locator(pen.field).first().waitFor({ state: 'visible', timeout: 10000 });
}
async function typeIn(page, kind, words) {
  await page.locator(PENS[kind].field).first().fill(words);
  await sleep(500);
}
// Words typed in window 2, and window 2 gone.
async function keep(ctx, kind) {
  const words = `kept ${kind} ${(serial += 1)}`;
  await openPenIn(ctx.w2, ctx.base, kind);
  await typeIn(ctx.w2, kind, words);
  await away(ctx.w2);
  return words;
}

// The buttons of window 1: the address it stands on, the press, and the act the notice names.
const OPENERS = {
  next: { at: COCO, press: (page) => button(page, 'Next version').click(), act: 'opening Next version', version: 'coconut-v2', button: 'Next version', opens: WHY },
  another: { at: COCO, press: (page) => button(page, 'Record another').click(), act: 'recording a batch', version: 'coconut-v2', button: 'Record another', opens: MACHINE },
  batch: { at: BASE2, press: (page) => button(page, 'Record batch').click(), act: 'recording a batch', version: 'standard-base-v2', button: 'Record batch', opens: MACHINE },
  correct: { at: X, press: (page) => button(page, 'Correct').click(), act: 'correcting a batch', version: 'coconut-v2', button: 'Correct', opens: MACHINE },
  correctY: { at: Y, press: (page) => button(page, 'Correct').click(), act: 'correcting a batch', version: 'coconut-v2', button: 'Correct', opens: MACHINE },
  homeTasting: { at: '/', home: true, press: (page) => page.locator('a[href="/notebook/coconut/coconut-v2/batch/coconut-v2-batch-02"]', { hasText: 'Record tasting' }).first().click(), act: 'recording a tasting', version: 'coconut-v2', opens: NOTE },
  phoneTasting: { at: Y, narrow: true, press: (page) => button(page, 'Record tasting').click(), act: 'recording a tasting', version: 'coconut-v2', button: 'Record tasting', opens: NOTE },
};
async function stand(page, base, opener) {
  await page.setViewportSize(opener.narrow ? NARROW : WIDE);
  if (opener.home) {
    await page.goto(base + opener.at, { waitUntil: 'load' });
    await page.waitForSelector('.home__list, .home__lead', { timeout: 20000 });
    await sleep(500);
  } else await go(page, base, opener.at);
}
const noticeIs = (page, words) => poll(() => readNotice(page), (text) => text === words, 2500, 25);

// ---- nothing kept: each button opens an empty pen, and says nothing ------------------------------------------------------
async function plain(ctx) {
  const { tag, w1, base } = ctx;
  for (const [name, opener] of Object.entries(OPENERS)) {
    await stand(w1, base, opener);
    await opener.press(w1);
    const opened = await poll(() => penIsOpen(w1), Boolean, 5000, 20);
    await sleep(250);
    check(opened.ok && (await readNotice(w1)) === '' && (await draftOf(w1, opener.version)) === null, tag(`KEEP nothing kept, ${name}: the pen opens, nothing is said and nothing is stored`), JSON.stringify([opened.value, await readNotice(w1)]));
    const focus = await focusOf(w1);
    ctx.focus[name] = focus;
    if (opener.button) {
      await cancel(w1);
      check((await focusOf(w1)) === opener.button, tag(`KEEP nothing kept, ${name}: focus lands in the pen and Cancel gives it back to the button`), `${focus} -> ${await focusOf(w1)}`);
    } else await cancel(w1);
  }
  const held = await poll(() => claimsHeld(w1), (names) => names.length === 0, 3000, 50);
  check(held.ok, tag('KEEP with every pen closed no window holds a version\'s pen'), JSON.stringify(held.value));
}

// ---- kept words and each button: OD_Other's table, and the button's own draft ------------------------------------------------
const PAIRS = [
  ['plan', 'next', KEPT], ['plan', 'another', other('Next version', 'recording a batch')], ['plan', 'correct', other('Next version', 'correcting a batch')], ['plan', 'homeTasting', other('Next version', 'recording a tasting')],
  ['record', 'another', KEPT], ['record', 'next', other('Batch', 'opening Next version')], ['record', 'correct', other('Batch', 'correcting a batch')], ['record', 'homeTasting', other('Batch', 'recording a tasting')], ['record', 'phoneTasting', other('Batch', 'recording a tasting')],
  ['correct', 'correct', KEPT], ['correct', 'next', other('Batch', 'opening Next version')], ['correct', 'another', other('Batch', 'recording a batch')], ['correct', 'correctY', other('Batch', 'correcting another batch')], ['correct', 'homeTasting', other('Batch', 'recording a tasting')],
  ['correctY', 'homeTasting', KEPT], ['correctY', 'phoneTasting', KEPT],
  ['tasting', 'correct', KEPT], ['tasting', 'next', other('Tasting', 'opening Next version')], ['tasting', 'another', other('Tasting', 'recording a batch')], ['tasting', 'correctY', other('Tasting', 'correcting another batch')], ['tasting', 'homeTasting', other('Tasting', 'recording another tasting')],
  ['tastingY', 'phoneTasting', KEPT], ['tastingY', 'homeTasting', KEPT],
];
async function pairs(ctx) {
  const { tag, w1, base } = ctx;
  for (const [kind, name, notice] of PAIRS) {
    const opener = OPENERS[name];
    const pen = PENS[kind];
    // Window 1 stands on its page before the words are kept, so only its press can know of them.
    await stand(w1, base, opener);
    const words = await keep(ctx, kind);
    const before = await draftOf(w1, 'coconut-v2');
    await opener.press(w1);
    const said = await noticeIs(w1, notice);
    const back = await poll(() => fieldValue(w1, pen.field), (value) => value === words, 3000, 50);
    const what = `${kind} kept, ${name} pressed:`;
    // Home's button loads the page afresh, which brought the words back before this change too.
    const LOSS = opener.home ? 'KEEP' : 'LOSS';
    check(back.ok, tag(`${LOSS} ${what} the kept words are in the pen that opens`), JSON.stringify(back.value));
    check(said.ok, tag(`${notice === KEPT ? LOSS : 'LOSS'} ${what} the notice says "${notice}"`), JSON.stringify(said.value));
    const address = kind.startsWith('correct') || kind.startsWith('tasting') ? pen.at : null;
    if (address) check((await pathOf(w1)) === address, tag(`${address === opener.at ? 'KEEP' : LOSS} ${what} the page stands on the draft's own batch`), await pathOf(w1));
    await sleep(400);
    const after = await draftOf(w1, 'coconut-v2');
    check(after !== null && after.kind === before.kind && wordsIn(after) === wordsIn(before), tag(`KEEP ${what} the store still holds them`), JSON.stringify([before?.kind, after?.kind, wordsIn(after)]));
    if (kind === 'tastingY' && name === 'phoneTasting') check((await focusOf(w1)) === 'Tasted', tag(`KEEP ${what} focus is on the Tasted date`), await focusOf(w1));
    await cancel(w1);
    const gone = await poll(() => draftOf(w1, 'coconut-v2'), (row) => row === null, 3000, 50);
    check(back.ok || !gone.ok, tag(`${LOSS} ${what} Cancel takes no words that were not on screen`), JSON.stringify([back.value, gone.value]));
    if ((await draftOf(w1, 'coconut-v2')) !== null) await clearDraft(w1, 'coconut-v2');
  }
}
const putDraft = (page, row) => page.evaluate((record) => new Promise((resolve) => {
  const open = indexedDB.open('sprinkles');
  open.onsuccess = () => { const db = open.result; const tx = db.transaction('drafts', 'readwrite'); tx.objectStore('drafts').put(record); tx.oncomplete = () => { db.close(); resolve(); }; };
}), row);
// A page that was not told of a kept draft: the row is taken out, the page opened, and the row put straight into the store,
// which no window hears of (17.1-02: a draft window 2 keeps is otherwise heard, and the page reads again).
async function notTold(page, versionId, row, open) {
  if (row === null) return;
  await clearDraft(page, versionId);
  await open();
  await putDraft(page, row);
}
const clearDraft = (page, versionId) => page.evaluate((id) => new Promise((resolve) => {
  const open = indexedDB.open('sprinkles');
  open.onsuccess = () => { const db = open.result; const tx = db.transaction('drafts', 'readwrite'); tx.objectStore('drafts').delete(id); tx.oncomplete = () => { db.close(); resolve(); }; };
}), versionId);

// ---- a pen open in window 2, untouched and typed in: nothing opens in window 1 ------------------------------------------------
async function heldElsewhere(ctx) {
  const { tag, w1, w2, base } = ctx;
  const cases = [
    ['plan', false, ['next', 'another', 'correct', 'homeTasting', 'phoneTasting']],
    ['record', true, ['next', 'another', 'correct', 'homeTasting']],
    ['correct', true, ['next', 'another', 'correct', 'correctY', 'homeTasting']],
    ['tastingY', false, ['next', 'correctY', 'phoneTasting']],
  ];
  for (const [kind, typed, names] of cases) {
    await openPenIn(w2, base, kind);
    const words = `open ${kind} ${(serial += 1)}`;
    if (typed) await typeIn(w2, kind, words);
    const row = await draftOf(w2, 'coconut-v2');
    for (const name of names) {
      const opener = OPENERS[name];
      await stand(w1, base, opener);
      const before = opener.home ? null : await pathOf(w1);
      // On an unchanged build the page has opened window 2's draft by itself, and the button is not there.
      if (opener.button && !(await has(w1, opener.button))) {
        fail(tag(`HOLD ${kind} open${typed ? ' with words' : ', untouched,'} in window 2, ${name}: the page opened window 2's draft by itself`));
        break;
      }
      if (opener.button) {
        await button(w1, opener.button).focus();
        await w1.keyboard.press('Enter');
      } else await opener.press(w1);
      const said = await askIs(w1);
      await sleep(300);
      const what = `${kind} open${typed ? ' with words' : ', untouched,'} in window 2, ${name} pressed:`;
      check(!(await penIsOpen(w1)), tag(`HOLD ${what} no pen opens`));
      check(said.ok, tag(`HOLD ${what} the notice says "${USED}"`), JSON.stringify(said.value));
      if (opener.button) {
        const within = await inAsk(w1);
        await putAway(w1);
        check(within && (await focusOf(w1)) === opener.button && (await pathOf(w1)) === before && (await has(w1, opener.button)), tag(`HOLD ${what} focus is in the notice, and after its Cancel on the button, whose label and page are as they were`), JSON.stringify([within, await focusOf(w1), await pathOf(w1)]));
      }
      check(JSON.stringify(await draftOf(w1, 'coconut-v2')) === JSON.stringify(row), tag(`KEEP ${what} the stored draft is as window 2 left it`));
      await cancel(w1);
      if (row && (await draftOf(w1, 'coconut-v2')) === null) break; // an unchanged build has destroyed it: the other buttons have nothing to meet
    }
    await go(w1, base, BASE2);
    check(await has(w1, 'Record batch'), tag(`KEEP ${kind} open in window 2: another version's page is free`));
    await button(w1, 'Record batch').click();
    const held = await askIs(w1);
    await sleep(300);
    check(held.ok && !(await penIsOpen(w1)), tag(`HOLD ${kind} open in window 2: the same press on another version gives the notice and opens nothing`), JSON.stringify(held.value));
    await w1.goto('about:blank');
    await cancel(w2);
    await sleep(200);
    if ((await draftOf(w2, 'coconut-v2')) !== null) await clearDraft(w2, 'coconut-v2');
  }
}

// ---- what window 2 does with its pen, and the next press in window 1 -----------------------------------------------------------
async function windowTwoEnds(ctx) {
  const { tag, w1, base } = ctx;
  const next = async (what, words) => {
    await button(w1, 'Next version').click();
    const opened = await poll(() => penIsOpen(w1), Boolean, 3000, 20);
    await sleep(250);
    const seen = [await fieldValue(w1, WHY), await readNotice(w1)];
    check(opened.ok && seen[0] === words && seen[1] === (words === '' ? '' : KEPT), tag(`${words === '' ? 'KEEP' : 'LOSS'} window 2 ${what}: the next press here opens ${words === '' ? 'an empty pen and says nothing' : `the words with "${KEPT}"`}`), JSON.stringify(seen));
    await cancel(w1);
  };
  await w1.setViewportSize(WIDE);
  await go(w1, base, BASE2);
  const openW2 = async () => { await ctx.w2.setViewportSize(WIDE); await go(ctx.w2, base, BASE2); await button(ctx.w2, 'Next version').click(); await ctx.w2.locator(WHY).waitFor(); };

  await openW2(); await ctx.w2.locator(WHY).fill('cancelled there'); await sleep(500);
  await cancel(ctx.w2); await next('cancels', '');
  await openW2(); await ctx.w2.close(); ctx.w2 = await ctx.context.newPage(); await sleep(200); await next('closes with nothing typed', '');
  await openW2(); await ctx.w2.locator(WHY).fill('left by window 2'); await sleep(500); await ctx.w2.close(); ctx.w2 = await ctx.context.newPage(); await sleep(200); await next('closes with words', 'left by window 2');
  // words typed inside the 250 ms before the window closes are written as it goes, or not at all: never half-lost here
  await openW2(); await ctx.w2.locator(WHY).fill('reloaded words'); await sleep(500);
  await ctx.w2.reload({ waitUntil: 'load' });
  const back = await poll(() => fieldValue(ctx.w2, WHY), (value) => value === 'reloaded words', 6000, 50);
  check(back.ok && (await readNotice(ctx.w2)) === KEPT, tag(`KEEP window 2 reloads: its pen comes back with "${KEPT}"`), JSON.stringify([back.value, await readNotice(ctx.w2)]));
  await button(w1, 'Next version').click();
  const said = await askIs(w1);
  check(said.ok && !(await penIsOpen(w1)), tag('HOLD window 2 has reloaded: the next press here gives the notice'), JSON.stringify(said.value));
  await putAway(w1); await cancel(ctx.w2);
  if ((await draftOf(w1, 'standard-base-v2')) !== null) await clearDraft(w1, 'standard-base-v2');
  // a Save in window 2: the page reads again, and the press opens an empty pen on what was saved
  await openW2();
  await ctx.w2.getByLabel('Sucrose, grams', { exact: true }).fill('77');
  await ctx.w2.getByLabel('Version name', { exact: true }).fill('saved there');
  await ctx.w2.getByRole('button', { name: 'Save over this version', exact: true }).click();
  await ctx.w2.getByRole('button', { name: 'Next version', exact: true }).waitFor();
  await button(w1, 'Next version').click();
  await w1.locator(WHY).waitFor();
  await sleep(250);
  const grams = await w1.getByLabel('Sucrose, grams', { exact: true }).inputValue();
  check(grams === '77' && (await readNotice(w1)) === '', tag('KEEP window 2 saves: the next press here opens an empty pen on what was saved'), JSON.stringify([grams, await readNotice(w1)]));
  await cancel(w1);
}

// ---- the page's own opening while window 2 has the pen, and while nobody has -----------------------------------------------------
async function arrivals(ctx) {
  const { tag, w1, w2, base } = ctx;
  for (const kind of ['plan', 'correct']) {
    await w1.setViewportSize(WIDE);
    await openPenIn(w2, base, kind);
    const words = `arrival ${kind} ${(serial += 1)}`;
    await typeIn(w2, kind, words);
    const row = await draftOf(w2, 'coconut-v2');
    await w1.goto(`${base}/`, { waitUntil: 'load' });
    await w1.getByRole('link', { name: 'Go to draft', exact: true }).first().click();
    let said = await askIs(w1);
    await sleep(400);
    check(said.ok && !(await penIsOpen(w1)), tag(`HOLD Go to draft with the ${kind} pen open in window 2: the page opens for reading and says "${USED}"`), JSON.stringify(said.value));
    await w1.goto('about:blank');
    await go(w1, base, COCO);
    said = await askIs(w1);
    check(said.ok && !(await penIsOpen(w1)) && (await pathOf(w1)) === COCO, tag(`HOLD the address opened with the ${kind} pen open in window 2: the same, and the address stays`), JSON.stringify([said.value, await pathOf(w1)]));
    // Rename is held here (17.1), so window 2 makes it.
    await away(w1);
    await renameRecipe(w2, `Coconut ${serial}`);
    check(JSON.stringify(await draftOf(w2, 'coconut-v2')) === JSON.stringify(row), tag(`HOLD the ${kind} draft row is as window 2 wrote it after all that`));
    check((await fieldValue(w2, PENS[kind].field)) === words, tag(`KEEP window 2 still shows its words`), JSON.stringify(await fieldValue(w2, PENS[kind].field)));
    await w2.reload({ waitUntil: 'load' });
    check((await poll(() => fieldValue(w2, PENS[kind].field), (value) => value === words, 6000, 50)).ok, tag('KEEP and has them after its own reload'));
    await cancel(w2);
    if ((await draftOf(w2, 'coconut-v2')) !== null) await clearDraft(w2, 'coconut-v2');
  }
  // nothing kept: a pen open and untouched elsewhere is no news to a page that only arrives
  await openPenIn(w2, base, 'plan');
  await go(w1, base, COCO);
  await sleep(500);
  check((await readNotice(w1)) === '' && !(await penIsOpen(w1)), tag('KEEP the page opened with an untouched pen in window 2 says nothing'), JSON.stringify(await readNotice(w1)));
  await cancel(w2);
  await openPenIn(w1, base, 'plan');
  check(await penIsOpen(w1), tag('KEEP and its pen opens once window 2 has cancelled'));
  await cancel(w1);
}

// ---- one window alone, and this window's own claim -----------------------------------------------------------------------------
async function oneWindow(ctx) {
  const { tag, w1, base } = ctx;
  await w1.setViewportSize(WIDE);
  await go(w1, base, COCO);
  // A batch kept from another page of the same window (its Notebook link), then Next version and Cancel.
  await button(w1, 'Record another').click();
  await w1.locator(MACHINE).fill('one window batch'); await sleep(500);
  await w1.locator('.shell__brand a').click();
  await poll(() => pathOf(w1), (where) => where === '/', 5000, 50);
  await w1.goBack(); await w1.waitForSelector('.notebook-recipe__name');
  const returned = await poll(() => fieldValue(w1, MACHINE), (value) => value === 'one window batch', 4000, 50);
  check(returned.ok, tag('KEEP one window: leaving the page and coming back opens its own draft, never refused'), JSON.stringify([returned.value, await readNotice(w1)]));
  await cancel(w1);

  // Cancel and press at once, many times: never refused, never the cancelled words.
  let refused = 0; let old = 0; let closed = 0;
  for (let i = 0; i < 12; i += 1) {
    await button(w1, 'Next version').click();
    await w1.locator(WHY).waitFor({ timeout: 5000 });
    if (i % 2 === 0) { await w1.locator(WHY).fill(`thrown away ${i}`); await sleep(350); }
    await w1.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancel').click();
      const press = () => { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Next version'); if (b) b.click(); else requestAnimationFrame(press); };
      press();
    });
    const opened = await poll(() => fieldValue(w1, WHY), (value) => value !== null, 4000, 20);
    if (!opened.ok) closed += 1;
    if (opened.value) old += 1;
    if ((await readNotice(w1)) !== '') refused += 1;
    await cancel(w1);
  }
  check(refused === 0 && old === 0 && closed === 0, tag('KEEP one window: Cancel and a press at once, 12 times, opens an empty pen each time'), JSON.stringify({ refused, old, closed }));

  // Its own reload with words in the pen, many times: the pen comes back, never refused.
  await button(w1, 'Next version').click();
  await w1.locator(WHY).fill('own reload'); await sleep(500);
  let lost = 0;
  const notices = new Set();
  for (let i = 0; i < 15; i += 1) {
    await w1.reload({ waitUntil: 'load' });
    const back = await poll(() => fieldValue(w1, WHY), (value) => value === 'own reload', 5000, 20);
    notices.add(await readNotice(w1));
    if (!back.ok) { lost += 1; break; }
  }
  check(lost === 0 && [...notices].join() === KEPT, tag(`KEEP one window: its own reload, 15 times, brings the pen back with "${KEPT}" and is never refused`), JSON.stringify([lost, [...notices]]));
  await cancel(w1);
  check((await poll(() => claimsHeld(w1), (names) => names.length === 0, 3000, 50)).ok, tag('KEEP one window: nothing is held after its last Cancel'), JSON.stringify(await claimsHeld(w1)));

  // Save as new version leaves for the child, and the parent is free again.
  await button(w1, 'Next version').click();
  await w1.getByLabel('Version name', { exact: true }).fill(`child ${(serial += 1)}`);
  await w1.getByRole('button', { name: 'Save as new version', exact: true }).click();
  await poll(() => pathOf(w1), (where) => where !== COCO, 8000, 50);
  await go(w1, base, COCO);
  await button(w1, 'Next version').click();
  check((await poll(() => penIsOpen(w1), Boolean, 3000, 20)).ok && (await readNotice(w1)) === '', tag('KEEP one window: after Save as new version the parent\'s pen opens empty'), JSON.stringify(await readNotice(w1)));
  await cancel(w1);
}

// ---- pressed in both windows at the same moment ----------------------------------------------------------------------------------
async function sameMoment(ctx) {
  const { tag, w1, w2, base } = ctx;
  await w1.setViewportSize(WIDE); await w2.setViewportSize(WIDE);
  await go(w1, base, X); await go(w2, base, X);
  const buttons = ['Next version', 'Record another', 'Correct'];
  let both = 0; let none = 0; let unsaid = 0; const wins = [0, 0];
  const ROUNDS = 30;
  for (let i = 0; i < ROUNDS; i += 1) {
    const names = [buttons[i % 3], buttons[(i + Math.floor(i / 3)) % 3]];
    const at = Date.now() + 120;
    await Promise.all([w1, w2].map((page, k) => page.evaluate(({ name, when }) => new Promise((resolve) => {
      const target = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
      const wait = () => { if (Date.now() < when) setTimeout(wait, 0); else { target.click(); resolve(); } };
      wait();
    }), { name: names[k], when: at + ((i % 5) - 2) * k })));
    await sleep(350);
    const open = [await penIsOpen(w1), await penIsOpen(w2)];
    if (open[0] && open[1]) both += 1;
    if (!open[0] && !open[1]) none += 1;
    if (open[0] !== open[1]) {
      const [winner, loser] = open[0] ? [0, 1] : [1, 0];
      wins[winner] += 1;
      if ((await askWords([w1, w2][loser])) !== USED) unsaid += 1;
    }
    for (const page of [w1, w2]) if ((await askWords(page)) !== null) await putAway(page);
    await cancel(w1); await cancel(w2);
  }
  check(both === 0 && none === 0, tag(`HOLD pressed in both windows at the same moment, ${ROUNDS} rounds: one pen opens each time`), JSON.stringify({ both, none, wins }));
  check(unsaid === 0 && both === 0, tag('HOLD and the other window gives the notice each time'), JSON.stringify({ unsaid, both }));
}

// ---- a kept Edit ------------------------------------------------------------------------------------------------------------------
// Edit pressed on the version's page and refused: focus on the button, the page where it was, no history entry.
async function inPlace({ tag, w1 }, name, what) {
  await w1.setViewportSize({ width: 1366, height: 420 });
  await button(w1, name).focus();
  await w1.evaluate(() => { window.scrollTo(0, 120); document.querySelector('.notebook').__probe = 'page'; });
  await sleep(100);
  const look = () => w1.evaluate(() => ({ y: Math.round(scrollY), entries: history.length, page: document.querySelector('.notebook')?.__probe === 'page' }));
  const before = await look();
  await w1.keyboard.press('Enter');
  const said = (await askIs(w1)).value;
  await sleep(600);
  await putAway(w1);
  const after = await look();
  check((await focusOf(w1)) === name && JSON.stringify(after) === JSON.stringify(before) && before.y > 0, tag(`STALE ${what}, ${name} pressed here: it is refused in place (focus, scroll, history, the same page)`), JSON.stringify([await focusOf(w1), before, after]));
  await w1.setViewportSize(WIDE);
  return said;
}
async function edit(ctx) {
  const { tag, w1, w2, base } = ctx;
  const EDIT_PATH = `${EDITABLE}/edit`;
  await w1.setViewportSize(WIDE);
  for (const [name, act] of [['Next version', 'opening Next version'], ['Record batch', 'recording a batch']]) {
    const words = await keep(ctx, 'edit');
    // A page of the site that opens no draft, to read the row from.
    await w1.goto(base + '/privacy');
    await notTold(w1, 'editable-v1', await draftOf(w1, 'editable-v1'), () => go(w1, base, EDITABLE));
    await button(w1, name).click();
    const said = await noticeIs(w1, other('Edit', act));
    const back = await poll(() => fieldValue(w1, EDIT_NAME), (value) => value === words, 3000, 50);
    check(back.ok && (await pathOf(w1)) === EDIT_PATH, tag(`LOSS an edit kept, ${name} pressed: the Edit page opens with its words`), JSON.stringify([back.value, await pathOf(w1)]));
    check(said.ok, tag(`LOSS an edit kept, ${name} pressed: it says "${other('Edit', act)}"`), JSON.stringify(said.value));
    if ((await pathOf(w1)) === EDIT_PATH) {
      await w1.reload({ waitUntil: 'load' });
      check((await noticeIs(w1, KEPT)).ok, tag(`LOSS and its reload says "${KEPT}"`), JSON.stringify(await readNotice(w1)));
    }
    await w1.goto(base + EDIT_PATH, { waitUntil: 'load' }); await sleep(700);
    await cancel(w1);
    if ((await draftOf(w1, 'editable-v1')) !== null) await clearDraft(w1, 'editable-v1');
  }
  // An Edit open in window 2 is a pen of the version.
  for (const typed of [false, true]) {
    await go(w1, base, EDITABLE);
    await openPenIn(w2, base, 'edit');
    if (typed) await typeIn(w2, 'edit', 'window 2 edits');
    const row = await draftOf(w1, 'editable-v1');
    await notTold(w1, 'editable-v1', row, () => go(w1, base, EDITABLE));
    await button(w1, 'Next version').click();
    const said = await askIs(w1);
    check(said.ok && !(await penIsOpen(w1)), tag(`HOLD an Edit open in window 2${typed ? ' with words' : ', untouched'}: Next version gives the notice and opens nothing`), JSON.stringify(said.value));
    await putAway(w1);
    // Edit itself, by its address: no second editor on one draft.
    await w1.goto(base + EDIT_PATH, { waitUntil: 'load' });
    await sleep(900);
    const seen = { path: await pathOf(w1), editor: await penIsOpen(w1), notice: await askWords(w1) };
    check(seen.path === EDITABLE && !seen.editor, tag(`HOLD an Edit open in window 2${typed ? ' with words' : ', untouched'}: the Edit page opened here goes to the version's page, for reading`), JSON.stringify(seen));
    check(seen.notice === USED, tag(`HOLD an Edit open in window 2${typed ? ' with words' : ', untouched'}: that page says "${USED}"`), JSON.stringify(seen.notice));
    check(JSON.stringify(await draftOf(w1, 'editable-v1')) === JSON.stringify(row), tag(`${typed ? 'HOLD' : 'KEEP'} an Edit open in window 2${typed ? ' with words' : ', untouched'}: the stored edit is as window 2 left it`));
    await away(w1);
    await cancel(w2);
    if ((await draftOf(w2, 'editable-v1')) !== null) await clearDraft(w2, 'editable-v1');
  }
  // An edit kept and open in window 2, Resume editing pressed here: the notice.
  await openPenIn(w2, base, 'edit'); await typeIn(w2, 'edit', 'window 2 edits again');
  await go(w1, base, EDITABLE);
  const resumed = await inPlace(ctx, 'Resume editing', 'an edit kept and open in window 2');
  check((await pathOf(w1)) === EDITABLE && !(await penIsOpen(w1)) && resumed === USED, tag(`HOLD an edit kept and open in window 2, Resume editing pressed here: no editor, and "${USED}"`), JSON.stringify([await pathOf(w1), resumed]));
  await away(w1);
  await cancel(w2);
  if ((await draftOf(w2, 'editable-v1')) !== null) await clearDraft(w2, 'editable-v1');
  // A pen open in window 2, untouched and typed in, and Edit pressed here.
  for (const typed of [false, true]) {
    await go(w1, base, EDITABLE);
    await openPenIn(w2, base, 'planE');
    if (typed) await typeIn(w2, 'planE', 'window 2 next version');
    const row = await draftOf(w1, 'editable-v1');
    await notTold(w1, 'editable-v1', row, () => go(w1, base, EDITABLE));
    const refused = await inPlace(ctx, 'Edit', `a pen open in window 2${typed ? ' with words' : ', untouched'}`);
    const what = `a pen open in window 2${typed ? ' with words' : ', untouched'}, Edit pressed here:`;
    check((await pathOf(w1)) === EDITABLE && !(await penIsOpen(w1)), tag(`HOLD ${what} no editor opens`), JSON.stringify([await pathOf(w1), refused]));
    check(refused === USED, tag(`HOLD ${what} the page says "${USED}"`), JSON.stringify(refused));
    check(JSON.stringify(await draftOf(w1, 'editable-v1')) === JSON.stringify(row), tag(`${typed ? 'HOLD' : 'KEEP'} ${what} the stored draft is as window 2 left it`));
    await away(w1);
    await cancel(w2);
    if ((await draftOf(w2, 'editable-v1')) !== null) await clearDraft(w2, 'editable-v1');
  }
  // Edit pressed on a page that stood before a Next version was kept elsewhere, with no tab holding the pen.
  const keptPlan = await keep(ctx, 'planE');
  await w1.goto(base + '/privacy');
  await notTold(w1, 'editable-v1', await draftOf(w1, 'editable-v1'), () => go(w1, base, EDITABLE));
  await button(w1, 'Edit').click();
  const planBack = await poll(() => fieldValue(w1, WHY), (value) => value === keptPlan, 4000, 50);
  check(planBack.ok && (await pathOf(w1)) === EDITABLE && (await readNotice(w1)) === KEPT, tag(`KEEP Edit pressed over a kept Next version, no tab open: its words open on the version's page with "${KEPT}"`), JSON.stringify([planBack.value, await readNotice(w1)]));
  await cancel(w1);
  if ((await draftOf(w1, 'editable-v1')) !== null) await clearDraft(w1, 'editable-v1');
  // Alone, Edit opens and is held for as long as it stands.
  await go(w1, base, EDITABLE);
  await button(w1, 'Edit').click();
  check((await poll(() => pathOf(w1), (where) => where === EDIT_PATH, 5000, 50)).ok && (await poll(() => has(w1, 'Cancel'), Boolean, 5000, 50)).ok, tag('KEEP Edit alone opens the editor'), await pathOf(w1));
  await cancel(w1);
}

// ---- the phone's width -----------------------------------------------------------------------------------------------------------------
const draftLine = (page) => page.evaluate(() => document.querySelector('.notebook-version__draft')?.textContent ?? null);
async function phone(ctx) {
  const { tag, w1, w2, base } = ctx;
  const words = await keep(ctx, 'plan');
  const row = await draftOf(w1, 'coconut-v2');
  await notTold(w1, 'coconut-v2', row, () => stand(w1, base, OPENERS.phoneTasting));
  await button(w1, 'Record tasting').focus();
  await w1.keyboard.press('Enter');
  const line = await poll(() => draftLine(w1), (text) => text !== null, 3000, 30);
  await sleep(300);
  check(!(await penIsOpen(w1)) && line.ok && /Finish it in a wider window\.$/.test(line.value ?? '') && !(await has(w1, 'Record tasting')) && (await readNotice(w1)) === '', tag('LOSS at 393, a Next version kept since the page opened, Record tasting pressed: nothing opens, nothing is said, the held line shows and the button is gone'), JSON.stringify([await penIsOpen(w1), line.value, await readNotice(w1)]));
  check(/^Version/.test(await focusOf(w1)), tag('LOSS at 393 and focus is on the version heading'), await focusOf(w1));
  check(JSON.stringify(await draftOf(w1, 'coconut-v2')) === JSON.stringify(row), tag('KEEP at 393 and the kept words are as they were'));
  await cancel(w1);
  if ((await draftOf(w1, 'coconut-v2')) === null) return;
  await w1.setViewportSize(WIDE);
  const wide = await poll(() => fieldValue(w1, WHY), (value) => value === words, 4000, 50);
  check(wide.ok && (await readNotice(w1)) === KEPT, tag('KEEP widening that window opens the draft'), JSON.stringify([wide.value, await readNotice(w1)]));
  await cancel(w1);

  // the same with the pen open in window 2: held shut, and widening says where it is
  await openPenIn(w2, base, 'plan'); await typeIn(w2, 'plan', 'open and wide');
  await w1.setViewportSize(NARROW); await go(w1, base, Y); await sleep(300);
  check((await draftLine(w1)) !== null && (await readNotice(w1)) === '', tag('KEEP at 393 the page opened with the plan open in window 2 holds it shut and says nothing'), JSON.stringify([await draftLine(w1), await readNotice(w1)]));
  await w1.setViewportSize(WIDE);
  const said = await askIs(w1);
  check(said.ok && (await askActs(w1)) === 'Close, Use it here' && !(await penIsOpen(w1)) && (await has(w1, 'Next version')), tag(`HOLD widening it opens nothing and says "${USED}", Close first`), JSON.stringify([said.value, await askActs(w1)]));
  await away(w1);
  await cancel(w2);
  if ((await draftOf(w2, 'coconut-v2')) !== null) await clearDraft(w2, 'coconut-v2');
}

// ---- a press while the page reads a change, with words kept ------------------------------------------------------------------------------
async function underRead(ctx) {
  const { tag, w1, b, base } = ctx;
  await w1.setViewportSize(WIDE);
  await go(w1, base, BASE2);
  await waitBar(w1, 'Up to date', 20000);
  await b.page.goto(base + BASE2, { waitUntil: 'load' });
  await nudge(b.page); await sleep(1500);
  await go(ctx.w2, base, BASE2); await button(ctx.w2, 'Record batch').click(); await ctx.w2.locator(MACHINE).fill('kept under a read'); await sleep(500); await away(ctx.w2);
  // window 1's next read of its version's batches takes three seconds
  await w1.evaluate(() => {
    const real = IDBIndex.prototype.getAll;
    IDBIndex.prototype.getAll = function getAll(...args) {
      if (this.name !== 'by-version') return real.apply(this, args);
      IDBIndex.prototype.getAll = real;
      const request = real.apply(this, args);
      const listen = request.addEventListener.bind(request);
      request.addEventListener = (type, listener) => listen(type, (event) => setTimeout(() => listener(event), 3000));
      return request;
    };
  });
  await renameRecipe(ctx.w2.url() === 'about:blank' ? (await go(ctx.w2, base, '/notebook/standard-base/standard-base-v1'), ctx.w2) : ctx.w2, `Base ${(serial += 1)}`);
  await sleep(300);
  await button(w1, 'Next version').click();
  await sleep(800);
  check(await penIsOpen(w1), tag('STALE a press while the page\'s own read is slow asks the store itself, and does not wait for it'));
  const back = await poll(() => fieldValue(w1, MACHINE), (value) => value === 'kept under a read', 6000, 50);
  check(back.ok && (await readNotice(w1)) === other('Batch', 'opening Next version'), tag('LOSS and then the kept words open, with the notice of both buttons'), JSON.stringify([back.value, await readNotice(w1)]));
  check((await recipeName(w1)) === `Base ${serial}`, tag('KEEP over the page as the read brought it'), JSON.stringify(await recipeName(w1)));
  await cancel(w1);
  if ((await draftOf(w1, 'standard-base-v2')) !== null) await clearDraft(w1, 'standard-base-v2');
}

// ---- a browser with no Web Locks -------------------------------------------------------------------------------------------------------------
async function noLocks(ctx) {
  const { tag, base, context } = ctx;
  const bare = async () => {
    const page = await context.newPage();
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined, configurable: true }));
    return page;
  };
  const p1 = await bare(); const p2 = await bare();
  const errors = [];
  for (const page of [p1, p2]) page.on('pageerror', (error) => errors.push(String(error)));
  await go(p1, base, COCO);
  check((await p1.evaluate(() => navigator.locks)) === undefined, tag('KEEP (set-up) the two windows have no Web Locks'));
  await go(p2, base, COCO); await button(p2, 'Record another').click(); await p2.locator(MACHINE).fill('kept without locks'); await sleep(500); await away(p2);
  await button(p1, 'Next version').click();
  const back = await poll(() => fieldValue(p1, MACHINE), (value) => value === 'kept without locks', 3000, 50);
  check(back.ok && (await readNotice(p1)) === other('Batch', 'opening Next version'), tag('LOSS no locks: the kept words come back on the press, with the notice'), JSON.stringify([back.value, await readNotice(p1)]));
  await cancel(p1);
  if ((await draftOf(p1, 'coconut-v2')) !== null) await clearDraft(p1, 'coconut-v2');
  await go(p2, base, COCO); await button(p2, 'Next version').click(); await p2.locator(WHY).waitFor();
  await button(p1, 'Next version').click();
  check((await poll(() => penIsOpen(p1), Boolean, 3000, 20)).ok && !/another tab/.test(await readNotice(p1)), tag('KEEP no locks: a pen open in the other window is not known, so the pen opens and nothing is said'), JSON.stringify(await readNotice(p1)));
  let wrong = 0;
  for (let i = 0; i < 6; i += 1) {
    await p1.locator(WHY).fill(`gone ${i}`); await sleep(350);
    await p1.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancel').click();
      const press = () => { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Next version'); if (b) b.click(); else requestAnimationFrame(press); };
      press();
    });
    const opened = await poll(() => fieldValue(p1, WHY), (value) => value !== null, 4000, 20);
    if (!opened.ok || opened.value !== '') wrong += 1;
  }
  check(wrong === 0, tag('KEEP no locks: Cancel and a press at once opens an empty pen, 6 times'), String(wrong));
  check(errors.length === 0, tag('KEEP no locks: no error on either page'), errors.join(' | '));
  await cancel(p1); await p1.close(); await p2.close();
}

// ---- the notice against the drawing -----------------------------------------------------------------------------------------------------------
const measure = (page, ask = false) => page.evaluate((asking) => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const n = document.querySelector(asking ? '.sc-ask' : '.page-status');
  if (!n) return {};
  const told = asking ? n.querySelector('.sc-ask__words') : n;
  const b = n.getBoundingClientRect();
  const s = getComputedStyle(n);
  const tabs = document.querySelector('.shell__tabs');
  const wide = (e) => { const r = e.getBoundingClientRect(); return `${r1(r.width)} by ${r1(r.height)}`; };
  const shownTabs = tabs && tabs.getBoundingClientRect().height ? `${r1(tabs.getBoundingClientRect().top - b.bottom)}px` : null;
  return {
    element: `${n.tagName} ${n.className} ${n.getAttribute('role')} ${n.getAttribute('aria-live')}`,
    words: told.textContent,
    notice: `${r1(b.width)} by ${r1(b.height)}`,
    lines: asking ? Math.round(told.getBoundingClientRect().height / parseFloat(getComputedStyle(told).lineHeight)) : Math.round((b.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - 2) / parseFloat(s.lineHeight)),
    b0: asking ? wide(n.querySelectorAll('button')[0]) : null,
    b1: asking ? wide(n.querySelectorAll('button')[1]) : null,
    said: document.querySelector('.page-status')?.textContent ?? '',
    foot: `${r1(innerHeight - b.bottom)}px`,
    footTabs: shownTabs,
    centred: Math.abs(b.left - (innerWidth - b.right)) < 3 ? 'yes' : 'no',
    openers: [...document.querySelectorAll('button')].filter((e) => /^(Next version|Record batch|Record another|Record tasting|Correct)$/.test(e.textContent.trim()) && e.getBoundingClientRect().width > 0).map((e) => `${e.textContent.trim()} ${wide(e)}`).join(', '),
  };
}, ask);
async function board(ctx) {
  const { tag, engine, base, browser } = ctx;
  const want = MEASURED[engine === 'chrome' ? 'chromium' : 'webkit'];
  // A coarse pointer, as the boards were measured: a device of its own, joined to the same maker.
  const device = await walk.openDevice(browser, 'C', { hasTouch: true, deviceScaleFactor: 1 });
  const { joinDevice } = await import('../../phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs');
  await joinDevice(device.page, `${base}/`);
  await device.page.waitForSelector('.shell', { timeout: 30000 });
  await walk.settled(device.page);
  const w1 = device.page; const w2 = await device.context.newPage();
  for (const page of [w1, w2]) page.setDefaultTimeout(8000);
  const shot = async (name) => { if (SHOTS) await w1.screenshot({ path: path.join(SHOTS, `built-${name}-${engine}.png`) }); };
  const against = async (what, key, words, fields) => {
    const said = await noticeIs(w1, words);
    const seen = await measure(w1);
    await shot(key);
    const drawn = want[key];
    check(said.ok && boardText.includes(words) && drawn.words === words, tag(`BOARD ${key}, ${what}: the words are the drawing's`), JSON.stringify([seen.words, drawn.words]));
    const differ = fields.filter((field) => String(seen[field]) !== String(drawn[field]));
    check(differ.length === 0, tag(`BOARD ${key}, ${what}: ${fields.join(', ')} as drawn`), JSON.stringify(Object.fromEntries(differ.map((field) => [field, [seen[field], drawn[field]]]))));
    check(seen.element === 'P page-status status polite', tag(`KEEP ${key}, ${what}: it is the page's own notice`), seen.element);
  };
  // The notice with buttons, beside TR's drawings of it: wb1, and wn1 on the phone. Its openers are OD's, as before.
  const asked = ASKED[engine === 'chrome' ? 'chromium' : 'webkit'];
  const widthOf = (size) => Number(size.split(' by ')[0]);
  // A page that only arrives has Close where a press has Cancel (wd1 draws that Word), and is that much narrower.
  const narrower = Math.round((widthOf(asked.wb1.notice) - widthOf(asked.wb1.b0) + widthOf(asked.wd1.b0)) * 10) / 10;
  const drawnAsk = {
    pressed: { ...asked.wb1, centred: 'yes', openers: want.ob1.openers },
    arrived: { ...asked.wb1, centred: 'yes', b0: asked.wd1.b0, notice: `${narrower} by ${asked.wb1.notice.split(' by ')[1]}` },
    phone: { ...asked.wn1, centred: 'yes' },
  };
  const beside = async (what, key, drawn, acts, fields) => {
    const said = await askIs(w1);
    const seen = await measure(w1, true);
    await shot(key);
    check(said.ok && askText.includes(USED) && drawn.words === USED, tag(`BOARD ${key}, ${what}: the words are the drawing's`), JSON.stringify([seen.words, drawn.words]));
    const differ = fields.filter((field) => String(seen[field]) !== String(drawn[field]));
    check(differ.length === 0, tag(`BOARD ${key}, ${what}: ${fields.join(', ')} as drawn`), JSON.stringify(Object.fromEntries(differ.map((field) => [field, [seen[field], drawn[field]]]))));
    check(seen.element === 'DIV sc-ask group null' && seen.said === '' && (await askActs(w1)) === acts, tag(`KEEP ${key}, ${what}: it is the library's notice with ${acts}, and no other sentence`), JSON.stringify([seen.element, seen.said, await askActs(w1)]));
  };
  const PRESSED = 'Cancel, Use it here';
  const figures = ['notice', 'lines', 'foot', 'b0', 'b1'];
  const rest = {};
  await go(w1, base, COCO); rest.coco = (await measure(w1)).openers;
  // part 2: pressed with the pen open in the other tab
  await go(w2, base, COCO); await button(w2, 'Next version').click(); await w2.locator(WHY).waitFor();
  await button(w1, 'Next version').click();
  await beside('Next version', 'ob1', drawnAsk.pressed, PRESSED, ['notice', 'lines', 'foot', 'centred', 'openers', 'b0', 'b1']);
  check((await measure(w1, true)).openers === rest.coco, tag('BOARD ob1: the buttons under the notice are as they were before the press'), (await measure(w1, true)).openers);
  await putAway(w1);
  await button(w1, 'Correct').click();
  await beside('Correct', 'ob4', drawnAsk.pressed, PRESSED, [...figures, 'centred']);
  await putAway(w1); await cancel(w2);
  // the page itself
  await button(w2, 'Next version').click(); await w2.locator(WHY).fill('Less sucrose, to try a softer scoop.'); await sleep(500);
  await go(w1, base, COCO);
  await beside('the page opened', 'ob6', drawnAsk.arrived, 'Close, Use it here', [...figures, 'centred']);
  await putAway(w1); await cancel(w2);
  // part 1: kept, no pen open
  await go(w1, base, COCO);
  await go(w2, base, COCO); await button(w2, 'Next version').click(); await w2.locator(WHY).fill('Less sucrose, to try a softer scoop.'); await sleep(500); await away(w2);
  await button(w1, 'Next version').click();
  await against('the kept words back', 'oa2', KEPT, ['notice', 'lines', 'foot', 'centred']);
  check((await focusOf(w1)) === 'Version name', tag('BOARD oa2: focus is where Next version puts it'), await focusOf(w1));
  await cancel(w1);
  // OD_Other: a batch kept, Next version pressed
  await go(w2, base, COCO); await button(w2, 'Record another').click(); await w2.locator(MACHINE).fill('Drew fast, a little soft at the edges.'); await sleep(500); await away(w2);
  await button(w1, 'Next version').click();
  await against('a batch kept, Next version pressed', 'oc2', other('Batch', 'opening Next version'), ['notice', 'lines', 'foot', 'centred']);
  check((await focusOf(w1)).startsWith('Churned'), tag('BOARD oc2: focus is on Churned'), await focusOf(w1));
  await cancel(w1);
  // Standard Base, Record batch
  await go(w1, base, BASE2); await go(w2, base, BASE2); await button(w2, 'Record batch').click(); await w2.locator(MACHINE).waitFor();
  await button(w1, 'Record batch').click();
  await beside('Record batch', 'ob2', drawnAsk.pressed, PRESSED, [...figures, 'centred']);
  await putAway(w1); await cancel(w2);
  // part 4: 393
  await w1.setViewportSize(NARROW); await w2.setViewportSize(NARROW);
  await go(w1, base, COCO); await go(w2, base, COCO); await button(w2, 'Record tasting').click(); await w2.locator(NOTE).waitFor();
  await button(w1, 'Record tasting').click();
  await beside('Record tasting at 393', 'on1', drawnAsk.phone, PRESSED, ['notice', 'lines', 'footTabs', 'centred', 'b0', 'b1']);
  await putAway(w1);
  await w2.locator(NOTE).fill('Coconut first, then a clean finish.'); await sleep(500); await away(w2);
  await button(w1, 'Record tasting').click();
  await against('a tasting kept, at 393', 'on2', KEPT, ['notice', 'lines', 'footTabs', 'centred']);
  check((await focusOf(w1)) === 'Tasted', tag('BOARD on2: the window goes to the Tasted date'), await focusOf(w1));
  await cancel(w1);
  // every sentence of the table is on the board
  const missing = PAIRS.map(([, , words]) => words).filter((words) => !boardText.includes(words));
  check(missing.length === 0, tag('BOARD every sentence this probe expects is written on the drawings'), JSON.stringify(missing));
  await device.context.close();
}

// ---- how long a press takes ---------------------------------------------------------------------------------------------------------------------
async function timing(ctx) {
  const { tag, w1, base } = ctx;
  await w1.setViewportSize(WIDE);
  await go(w1, base, COCO);
  const times = [];
  for (let i = 0; i < 12; i += 1) {
    times.push(await w1.evaluate(() => new Promise((resolve) => {
      const start = performance.now();
      const done = () => { const focus = document.activeElement; if (focus?.getAttribute('aria-label') === 'Version name') { watch.disconnect(); resolve(performance.now() - start); } };
      const watch = new MutationObserver(done);
      watch.observe(document.body, { childList: true, subtree: true });
      [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Next version').click();
      done();
    })));
    await cancel(w1);
  }
  times.sort((x, y) => x - y);
  console.log(`INFO ${tag(`Next version, from the press to focus in the pen, 12 presses: median ${times[6].toFixed(1)} ms, longest ${times[11].toFixed(1)} ms`)}`);
}

// The boards first, over the seed as it stands; the probe's own rows after that.
const rows = ({ w1 }) => putRaw(w1);

// ---- records older than the store's ---------------------------------------------------------------------------------------------------------
const RENAME = 'textarea[aria-label="Recipe name"]';
const openRename = async (page, words) => { await button(page, 'Rename').click(); await page.locator(RENAME).waitFor(); await page.locator(RENAME).fill(words); };
// The pen's own Cancel: with the Rename form open there are two.
const penCancel = (page) => page.locator('button:not(.notebook-recipe__form button, .sc-ask button)', { hasText: /^Cancel$/ }).first();
const PEN_FIELDS = [WHY, MACHINE, NOTE];
const penShown = (page) => page.evaluate((fields) => { for (const f of fields) { const e = document.querySelector(f); if (e) return { f, v: e.value }; } return null; }, PEN_FIELDS);
// With Rename open in window 1, window 2's first press of each part meets the notice (17.1), so it takes the place.
const pressThere = async (page, name, renaming) => {
  await button(page, name).click();
  if (!renaming) return;
  await askIs(page);
  await useItHere(page);
};
const saveNewBatch = async (page, words, renaming) => {
  await pressThere(page, 'Record another', renaming);
  await page.locator(MACHINE).first().fill(words);
  await page.locator('input[type="date"]').first().fill('2026-12-22');
  const from = await pathOf(page);
  await page.getByRole('button', { name: 'Save batch', exact: true }).last().click();
  await poll(() => pathOf(page), (where) => where !== from, 8000, 50);
  await button(page, 'Correct').waitFor();
};
const CLEAN = ['coconut-v2', 'editable-v1', 'standard-base-v2'];
const cleanUp = async ({ w1, w2, base }) => { await away(w2); await w1.goto(`${base}/privacy`, { waitUntil: 'load' }); for (const id of CLEAN) await clearDraft(w1, id); };
// `where` names the build. With Rename open a page that is told does not read either; on the plain build it is never told.
async function stale(ctx, where, renamings) {
  const { tag, w1, w2, base } = ctx;
  await w1.setViewportSize(WIDE); await w2.setViewportSize(WIDE);
  for (const renaming of renamings) {
    const build = `${where}${renaming ? ', Rename open here' : ''}:`;
    // A hosted page with nothing open is told of the save, so there these passed before the fix round too.
    const how = `${where === 'hosted build' && !renaming ? 'KEEP' : 'STALE'} ${build}`;
    const typedName = `typed ${(serial += 1)}`;
    const stands = async () => !renaming || (await fieldValue(w1, RENAME)) === typedName;

    // a Correct kept on a batch this page has never read
    await go(w1, base, COCO); if (renaming) await openRename(w1, typedName);
    await go(w2, base, COCO); await saveNewBatch(w2, 'a new batch', renaming); await sleep(300);
    const batchPath = await pathOf(w2);
    await button(w2, 'Correct').click(); await w2.locator(MACHINE).first().fill('corrected in window 2'); await sleep(500); await away(w2);
    await button(w1, 'Next version').click();
    const back = await poll(() => fieldValue(w1, MACHINE), (value) => value === 'corrected in window 2', 4000, 50);
    check(back.ok && (await pathOf(w1)) === batchPath && (await readNotice(w1)) === other('Batch', 'opening Next version'), tag(`${how} a Correct kept on a batch window 2 has just saved comes back on Next version`), JSON.stringify([back.value, await readNotice(w1)]));
    check((await draftOf(w1, 'coconut-v2'))?.payload.atTheMachine === 'corrected in window 2', tag(`${how} and the store still holds it`));
    if (renaming) check(await stands(), tag(`KEEP ${build} and the name typed in Rename stands`), JSON.stringify(await fieldValue(w1, RENAME)));
    await cleanUp(ctx);

    // a Next version kept on a version whose rows window 2 has changed (an Edit that takes a row away)
    await go(w1, base, EDITABLE); if (renaming) await openRename(w1, typedName);
    await go(w2, base, EDITABLE); await pressThere(w2, 'Edit', renaming); await w2.locator(EDIT_NAME).first().waitFor();
    await w2.getByRole('button', { name: /^remove /i }).last().click(); await sleep(150);
    await button(w2, 'Save').click(); await poll(() => pathOf(w2), (path_) => path_ === EDITABLE, 8000, 50);
    await button(w2, 'Next version').click(); await w2.locator(WHY).fill('typed over fewer rows'); await sleep(500); await away(w2);
    await button(w1, 'Next version').click();
    const plan = await poll(() => fieldValue(w1, WHY), (value) => value === 'typed over fewer rows', 4000, 50);
    check(plan.ok && (await readNotice(w1)) === KEPT && (await draftOf(w1, 'editable-v1')) !== null, tag(`${how} a Next version kept after window 2's Edit took a row away comes back`), JSON.stringify([plan.value, await readNotice(w1)]));
    if (renaming) check(await stands(), tag(`KEEP ${build} and the name typed in Rename stands then too`), JSON.stringify(await fieldValue(w1, RENAME)));
    await cleanUp(ctx);

    // nothing kept: the pen has window 2's figure (bug-pen-opens-on-old-figures-while-rename-open)
    const grams = String(200 + (serial += 1));
    await go(w1, base, BASE2); if (renaming) await openRename(w1, typedName);
    await go(w2, base, BASE2); await pressThere(w2, 'Next version', renaming);
    await w2.getByLabel('Sucrose, grams', { exact: true }).fill(grams); await w2.getByLabel('Version name', { exact: true }).fill('v2');
    await button(w2, 'Save over this version').click(); await button(w2, 'Next version').waitFor(); await sleep(200);
    await button(w1, 'Next version').click(); await w1.locator(WHY).waitFor();
    const seen = await w1.getByLabel('Sucrose, grams', { exact: true }).inputValue();
    check(seen === grams && (await stands()), tag(`${how} Next version opens on the figure window 2 has just saved`), JSON.stringify([seen, grams]));
    await penCancel(w1).click(); await sleep(300);
    check(await stands(), tag(`KEEP ${build} Cancel closes the pen and nothing else`));
    await cleanUp(ctx);
  }
}
async function staleHosted(ctx) {
  const { tag, w1, b, base } = ctx;
  await stale(ctx, 'hosted build', [false, true]);
  // the same figure from another device
  await go(w1, base, BASE2); await waitBar(w1, 'Up to date', 20000);
  await b.page.goto(base + BASE2, { waitUntil: 'load' }); await nudge(b.page); await sleep(1500);
  await openRename(w1, 'typed under a pull');
  const shown = () => w1.evaluate(() => [...document.querySelectorAll('tr, li')].filter((row) => /Sucrose/.test(row.textContent)).map((row) => row.textContent.replace(/\s+/g, ' ').trim())[0] ?? '');
  const old = await shown();
  await walk.saveOverWithGrams(b.page, base, 91); await waitBar(b.page, 'Up to date', 20000);
  await nudge(w1);
  const pulled = await poll(async () => (await readDb(w1, ['versions'])).stores.versions.find((row) => row.id === 'standard-base-v2').rows.find((row) => /Sucrose/.test(row.ingredientName)).portions[0].grams, (value) => value === 91, 15000, 100);
  await sleep(500);
  check(pulled.ok && (await shown()) === old, tag('KEEP another device\'s change under Rename: the page is not redrawn'), JSON.stringify([pulled.value, old, await shown()]));
  await button(w1, 'Next version').click(); await w1.locator(WHY).waitFor();
  const seen = await w1.getByLabel('Sucrose, grams', { exact: true }).inputValue();
  check(seen === '91' && (await fieldValue(w1, RENAME)) === 'typed under a pull', tag('STALE another device\'s change under Rename: Next version opens on the new figure, and the typed name stands'), JSON.stringify([seen, await fieldValue(w1, RENAME)]));
  await penCancel(w1).click(); await sleep(200); await cancel(w1);
  check((await noticeIs(w1, 'Updated from another device.')).ok && /91\s*g/.test(await shown()), tag('KEEP and once both have closed the page shows it and says "Updated from another device."'), JSON.stringify([await readNotice(w1), await shown()]));
  await cleanUp(ctx);
}

// ---- a random walk of two windows, Rename among the acts ---------------------------------------------------------------------------------------
async function randomWalk(ctx, where, seed, steps) {
  const { tag, base, context } = ctx;
  let state = seed * 7919;
  const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  const pick = (list) => list[Math.floor(random() * list.length)];
  const OPEN = ['Next version', 'Record another', 'Correct', 'Record tasting'];
  const errors = [];
  const fresh = async () => { const page = await context.newPage(); page.setDefaultTimeout(6000); page.on('pageerror', (error) => errors.push(String(error))); await page.setViewportSize(WIDE); return page; };
  const wins = [await fresh(), await fresh()];
  for (const page of wins) await go(page, base, pick([COCO, X, Y]));
  const inApp = async (page) => (await pathOf(page)).startsWith(COCO);
  // A Rename pressed beside the other window's form is refused (17.1): it ends when the notice stands.
  const openRename = async (page, words) => {
    await button(page, 'Rename').click();
    await poll(async () => [await fieldValue(page, RENAME), await askWords(page)], ([value, ask]) => value !== null || ask === USED, 6000, 50);
    await sleep(200);
    if ((await fieldValue(page, RENAME)) === null && (await askWords(page)) === USED) { await putAway(page); return false; }
    await page.locator(RENAME).waitFor(); await page.locator(RENAME).fill(words);
    return true;
  };
  let live = null; let refused = 0; let back = 0; let renamed = 0; let saved = 0; const problems = []; const log = [];
  for (let i = 0; i < steps && problems.length < 3; i += 1) {
    const k = Math.floor(random() * 2); let page = wins[k];
    if (!(await inApp(page))) await go(page, base, pick([COCO, X, Y]));
    const pen = await penShown(page); const form = await fieldValue(page, RENAME);
    const op = pick(pen ? ['type', 'type', 'type', 'cancel', 'cancel', 'save', 'save', 'reload', 'home', 'close', 'width', 'rename'] : ['press', 'press', 'press', 'press', 'press', 'both', 'rename', 'rename', 'reload', 'goto', 'width', 'home']);
    let what = `${i} w${k + 1} ${op}`;
    const typedName = form;
    let mustStand = false;
    try {
      if (op === 'press') {
        const there = []; for (const name of OPEN) if (await has(page, name)) there.push(name);
        if (there.length) { const name = pick(there); what += ` ${name}`; await button(page, name).click({ timeout: 1500 }).catch(() => {}); mustStand = typedName !== null; }
      } else if (op === 'both') {
        await Promise.all(wins.map(async (win) => { if ((await inApp(win)) && !(await penShown(win)) && (await has(win, 'Correct'))) await button(win, 'Correct').click({ timeout: 1500 }).catch(() => {}); }));
      } else if (op === 'type') { const words = `token-${seed}-${i}`; await page.locator(pen.f).first().fill(words); live = words; await sleep(pick([0, 120, 300])); what += ` ${words}`; } else if (op === 'cancel') { await penCancel(page).click(); live = null; mustStand = typedName !== null; } else if (op === 'save') {
        const date = page.locator('input[type="date"]').first();
        if (pen.f !== WHY && (await date.count())) { if ((await date.inputValue()) === '') await date.fill('2026-12-22'); await page.getByRole('button', { name: 'Save batch', exact: true }).last().click(); const done = await poll(() => penShown(page), (value) => value === null, 4000, 50); if (done.ok) { live = null; saved += 1; } }
      } else if (op === 'rename') {
        if (form === null) { if (await openRename(page, `name ${seed} ${i}`)) renamed += 1; else refused += 1; } else await page.locator('.notebook-recipe__form').getByRole('button', { name: 'Cancel', exact: true }).click();
      } else if (op === 'reload') await page.reload({ waitUntil: 'load' });
      else if (op === 'home') await page.locator('.shell__brand a').first().click();
      else if (op === 'goto') await go(page, base, pick([COCO, X, Y]));
      else if (op === 'width') await page.setViewportSize(page.viewportSize().width === 1366 ? NARROW : WIDE);
      else if (op === 'close') { await page.close(); wins[k] = await fresh(); page = wins[k]; await go(page, base, pick([COCO, X, Y])); }
    } catch (error) { what += ` ! ${String(error.message).split('\n')[0]}`; }
    await sleep(450);
    const pens = []; const notices = [];
    for (const win of wins) { pens.push((await inApp(win)) ? await penShown(win) : null); notices.push(await readNotice(win)); }
    if (notices.some((words) => /another tab/.test(words)) || (await Promise.all(wins.map(askWords))).includes(USED)) refused += 1;
    if (notices.some((words) => /raft kept/.test(words))) back += 1;
    const row = await draftOf(wins[0], 'coconut-v2'); const rowText = row ? JSON.stringify(row.payload) : '';
    const held = await claimsHeld(wins[0]);
    log.push(`${what} | live ${live} | ${JSON.stringify(pens.map((p) => p?.v ?? null))} | row ${row ? row.kind : 'none'} | ${JSON.stringify(notices)} | ${held.length}`);
    const wrong = [];
    if (pens[0] && pens[1]) wrong.push('two pens');
    if (live && !rowText.includes(live)) wrong.push('the words typed last are not in the store');
    if (!live && row) wrong.push('a draft nobody typed is left');
    if (live) for (const p of pens) if (p && p.v !== live) wrong.push('a pen does not show the kept words');
    if (!pens[0] && !pens[1] && held.length) wrong.push('a claim with no pen');
    if (mustStand && (await fieldValue(page, RENAME)) !== typedName) wrong.push('the words typed in Rename are gone');
    if (wrong.length) { problems.push(`${wrong.join(', ')}: ${log.slice(-5).join(' // ')}`); live = row ? (rowText.match(/token-[\d-]+/) ?? [null])[0] : null; }
  }
  check(problems.length === 0 && errors.length === 0, tag(`WALK ${where}, seed ${seed}, ${steps} steps with Rename, saves and widths: one pen, no words lost, no claim left`), [...problems, ...errors].join('\n    ').slice(0, 3000));
  console.log(`INFO ${tag(`walk ${where}: ${JSON.stringify({ refused, back, renamed, saved })}`)}`);
  for (const page of wins) await page.close().catch(() => {});
  await cleanUp(ctx);
}

// ---- the build with no central store -------------------------------------------------------------------------------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const serveFiles = (dir) => new Promise((resolve) => {
  const server = http.createServer((request, response) => {
    const asked = path.join(dir, path.normalize(new URL(request.url, 'http://x').pathname));
    const file = existsSync(asked) && statSync(asked).isFile() ? asked : path.join(dir, 'index.html');
    response.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    response.end(readFileSync(file));
  });
  server.listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
});
async function plainBuild({ tag, browser }) {
  const dir = process.env.PROBE_PLAIN;
  if (!dir || !existsSync(path.join(dir, 'index.html'))) { fail(tag('PROBE_PLAIN names no build')); return; }
  const site = await serveFiles(dir);
  const context = await browser.newContext({ viewport: WIDE, ...(browser.browserType().name() === 'webkit' ? { serviceWorkers: 'block' } : {}) });
  try {
    const w1 = await context.newPage(); const w2 = await context.newPage();
    for (const page of [w1, w2]) page.setDefaultTimeout(8000);
    const ctx = { tag, context, w1, w2, base: site.base };
    await go(w1, site.base, COCO);
    await putRaw(w1);
    await stale(ctx, 'plain build', [false, true]);
    await randomWalk(ctx, 'plain build', seedOf(11), 90);
  } finally { await context.close(); site.close(); }
}
const seedOf = (seed) => Number(args.find((a) => a.startsWith('--seed='))?.slice('--seed='.length) ?? seed);
const hostedWalk = (ctx) => randomWalk(ctx, 'hosted build', seedOf(7), 90);
const STEPS = { board, rows, plain, pairs, heldElsewhere, windowTwoEnds, arrivals, oneWindow, sameMoment, edit, phone, underRead, staleHosted, hostedWalk, plainBuild, noLocks, timing };
for (const [engine, launcher, options] of ENGINES) {
  const tag = (line) => `${engine} ${line}`;
  let entry = null; let browser = null;
  try {
    entry = await startEntry(`rsk-${engine}`, DIST, await freePort());
    browser = await launcher.launch(options);
    const { a, b } = await joinPair(browser, entry.base);
    const ctx = { tag, engine, browser, base: entry.base, context: a.context, b, w1: a.page, w2: await a.context.newPage(), focus: {} };
    for (const page of [ctx.w1, ctx.w2]) page.setDefaultTimeout(8000);
    for (const [name, step] of Object.entries(STEPS)) {
      if (PARTS && !PARTS.includes(name) && name !== 'rows') continue;
      const started = Date.now();
      try {
        await step(ctx);
      } catch (error) {
        fail(tag(`probe threw in ${name}: ${String(error.stack ?? error.message).split('\n').slice(0, 6).join(' / ')}`));
        for (const page of [ctx.w1, ctx.w2]) await page.goto('about:blank').catch(() => {});
        await go(ctx.w1, entry.base, BASE2).catch(() => {});
        for (const id of ['coconut-v2', 'standard-base-v2', 'editable-v1']) await clearDraft(ctx.w1, id).catch(() => {});
      }
      console.log(`INFO ${tag(`${name} took ${Math.round((Date.now() - started) / 1000)} s`)}`);
    }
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
