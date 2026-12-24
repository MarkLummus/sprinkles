// 261224-62h: a kept Correct (or Record tasting) draft over a batch that has changed since the typing began
// (bug-kept-correct-draft-overwrites-newer-batch). Device A has two windows (two pages of one context), device B is a
// second one. The site, the devices and the page helpers are the phase 17 walk's (17-sync-walk.mjs), imported and not
// changed: a local dev entry on a free 127.0.0.1 port with a local D1, seeded recipes and made-up words.
//
// A batch has two parts, the churn and the tasting (17-CONTEXT D-01). In each part the maker types one field and the
// other side changes that field and a second one, so a line can tell a part taken over from a part put back.
//
// Lines: LOSS is what the change is for (they fail on a build of 5a641aea), KEEP is what must stay as it was (passes on
// both builds), INFO is a reading and no check.
//
// How the batch comes to change under a kept draft: a file imported in either window (the real Import, step `file`; the
// other steps put the row as Import does, with no click); another window's own Save where the browser has no Web Locks
// (the LAN preview, step `lan`, on PROBE_PLAIN); another device's change (step `device`), which waits behind the draft.
//
// Usage from the repo root, one engine at a time. PROBE_DIST is a scratch build made with SPRINKLES_CENTRAL=on and
// PROBE_PLAIN one made without it, never app/dist; TMPDIR keeps the walk's scratch sites in a folder of the caller's.
//   TMPDIR=<scratch> PROBE_DIST=<scratch build> PROBE_PLAIN=<plain scratch build> WRANGLER=app/node_modules/.bin/wrangler \
//     node ".planning/quick/261224-62h-a-kept-correct-draft-keeps-what-changed-/261224-62h-probe.mjs" --engine=webkit|chrome [--only=step,step]
// It ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
//
// The engines are Playwright WebKit and the installed Google Chrome on the Mac. Nothing here is device-verified.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { sameRecord } from '../../../app/src/domain/canonical.js';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { DIST, bodyText, check, exportFile, fail, freePort, goThisDevice, importFile, joinPair, nudge, offlineApi, poll, readBar, readDb, readNotice, sleep, startEntry, stopEntry, tally } = walk;
const args = process.argv.slice(2);
const ONLY = args.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const PARTS = args.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',') ?? null;
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].filter(([name]) => !ONLY || ONLY === name);

const KEPT = 'Draft kept. Cancel discards it.';
const CLASH = 'Changed on two devices. The last change was kept; the other is saved as a copy.';
const VERSION = '/notebook/coconut/coconut-v2';
const X_ID = 'coconut-v2-batch-01';
const Y_ID = 'coconut-v2-batch-02';
const at = (id) => `${VERSION}/batch/${id}`;
const X = at(X_ID);
const Y = at(Y_ID);
const WIDE = { width: 1366, height: 1024 };
const NARROW = { width: 393, height: 852 };
const MACHINE = 'textarea[aria-label="At the machine"]';
const NEXT = 'textarea[aria-label="Next time"]';
const NOTE = 'textarea[aria-label="How did it turn out?"]';

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const penIsOpen = async (page) => (await page.getByRole('button', { name: 'Save batch', exact: true }).count()) > 0;
const go = async (page, base, to) => {
  await page.goto(base + to, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
  await sleep(350);
};
// A page of the app with no recipe on it: the engine runs there and no draft opens.
const park = async (page, base) => { await page.goto(`${base}/privacy`, { waitUntil: 'load' }); await sleep(250); };
const cancel = async (page) => { await button(page, 'Cancel').click(); await poll(() => penIsOpen(page), (open) => !open, 4000, 50); await sleep(350); };
const value = (page, selector) => page.locator(selector).first().inputValue({ timeout: 300 }).catch(() => null);
const tastedOf = (page) => page.evaluate(() => [...document.querySelectorAll('label')].find((l) => l.querySelector('.pen-caption')?.textContent.trim() === 'Tasted')?.querySelector('input')?.value ?? null);

const batchOf = async (page, id = X_ID) => ((await readDb(page, ['batches'])).stores.batches ?? []).find((row) => row.id === id) ?? null;
const draftOf = async (page) => ((await readDb(page, ['drafts'])).stores.drafts ?? []).find((row) => row.versionId === 'coconut-v2') ?? null;
// The copies kept of a batch, oldest first, by the store's own order.
const copiesOf = async (page, id = X_ID) => ((await readDb(page, ['kept'])).stores.kept ?? []).filter((row) => row.id === id && row.tbl === 'batches').sort((x, y) => x.seq - y.seq).map((row) => (typeof row.body === 'string' ? JSON.parse(row.body) : row.body));
const writes = (page, stores, rows) => page.evaluate(({ stores: names, rows: list }) => new Promise((resolve, reject) => {
  const open = indexedDB.open('sprinkles');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction(names, 'readwrite');
    for (const [name, row] of list) tx.objectStore(name).put(row);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  };
}), { stores, rows });
const putBatch = (page, batch) => writes(page, ['batches'], [['batches', batch]]);
const clearDrafts = (page) => page.evaluate(() => new Promise((resolve) => {
  const open = indexedDB.open('sprinkles');
  open.onsuccess = () => { const db = open.result; const tx = db.transaction('drafts', 'readwrite'); tx.objectStore('drafts').clear(); tx.oncomplete = () => { db.close(); resolve(); }; };
}));

// The device has sent the batch and had its answer: its base is the batch it holds.
async function sent(page, id = X_ID) {
  const done = await poll(async () => {
    await nudge(page);
    await sleep(250);
    const { batches = [], syncMeta = [] } = (await readDb(page, ['batches', 'syncMeta'])).stores;
    const row = syncMeta.find((entry) => entry.key === `batches:${id}`);
    const batch = batches.find((entry) => entry.id === id);
    return Boolean(row?.base && !row.sent && sameRecord(row.base, batch));
  }, Boolean, 20000, 200);
  if (!done.ok) throw new Error(`the batch ${id} was not sent`);
}
// Both devices hold the same batch, sent and answered; its body.
async function level(ctx, id = X_ID) {
  await sent(ctx.w1, id);
  const done = await poll(async () => {
    await nudge(ctx.b.page);
    await sleep(300);
    const [here, there] = [await batchOf(ctx.w1, id), await batchOf(ctx.b.page, id)];
    return here && there && sameRecord(here, there) ? here : null;
  }, Boolean, 20000, 200);
  return done.value ? done.value : { onA: await batchOf(ctx.w1, id), onB: await batchOf(ctx.b.page, id), notLevel: true };
}

let serial = 0;
const mark = (who, what) => `${who} ${what} ${(serial += 1)}`;
const day = (n) => `2026-11-${String((n % 28) + 1).padStart(2, '0')}`;
// The other side's change: two fields of each named part.
function changed(batch, parts) {
  const next = structuredClone(batch);
  if (parts.includes('churn')) Object.assign(next.churn, { atTheMachine: mark('other', 'machine'), nextTimeNote: mark('other', 'next') });
  if (parts.includes('tasting')) next.tasting = { ...(next.tasting ?? BLANK_TASTING), note: mark('other', 'tasting'), tastedDate: day((serial += 1)) };
  next.changed = new Date().toISOString();
  return next;
}
const BLANK_TASTING = { tastedDate: null, temperingMinutes: null, tastingTempC: null, marks: {}, note: null, defects: null, declaredDefects: null, meltTestG: null, meltStyle: null, fromFreezer: null };

// The maker's own words, typed in Correct in one window, which then goes away and leaves them kept.
async function typeParts(page, parts) {
  const words = {};
  for (const part of parts) {
    words[part] = mark('maker', part);
    await page.locator(part === 'churn' ? MACHINE : NOTE).first().fill(words[part]);
  }
  await sleep(500);
  return words;
}
async function keepCorrect(page, base, parts, id = X_ID) {
  await page.setViewportSize(WIDE);
  await go(page, base, at(id));
  await button(page, 'Correct').click();
  await page.locator(MACHINE).first().waitFor();
  const words = await typeParts(page, parts);
  await park(page, base);
  return words;
}

// What the open pen shows, and what a batch holds, as one list of the four fields.
const shown = async (page) => [await value(page, MACHINE), await value(page, NEXT), await value(page, NOTE), await tastedOf(page)];
const held = (batch) => [batch?.churn.atTheMachine ?? '', batch?.churn.nextTimeNote ?? '', batch?.tasting?.note ?? null, batch?.tasting ? (batch.tasting.tastedDate ?? '') : null];
// What has to stand: the maker's part as an open pen would have it (the batch as it was, and the words), every other
// part as the newest batch has it.
function due(before, newest, words) {
  const [m0, n0, t0, d0] = held(before);
  const [m1, n1, t1, d1] = held(newest);
  return [...(words.churn ? [words.churn, n0] : [m1, n1]), ...(words.tasting ? [words.tasting, d0 ?? ''] : [t1, d1])];
}
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const save = async (page) => {
  await page.getByRole('button', { name: 'Save batch', exact: true }).last().click();
  await poll(() => penIsOpen(page), (open) => !open, 8000, 50);
  await sleep(200);
};
const inBoth = (words, others) => Object.keys(words).filter((part) => others.includes(part));

// One round after the draft has come back: the screen, the Save, both devices, the copy.
async function finish(ctx, what, { before, newest, words, copies, screen = true, label = 'LOSS', id = X_ID }) {
  const { tag, w1, b } = ctx;
  const want = due(before, newest, words);
  if (screen) check(same(await shown(w1), want), tag(`${label} ${what}: the draft comes back with the maker's words, the other parts as they are now`), JSON.stringify([await shown(w1), want]));
  check((await readNotice(w1)) === KEPT, tag(`KEEP ${what}: the notice is "${KEPT}"`), JSON.stringify(await readNotice(w1)));
  const [onA, onB] = [(await copiesOf(w1, id)).length, (await copiesOf(b.page, id)).length];
  await save(w1);
  const stands = await level(ctx, id);
  check(same(held(stands), want), tag(`${label} ${what}: Save batch, and both devices hold the maker's part and the other parts as they were changed`), JSON.stringify([stands.notLevel ? [held(stands.onA), held(stands.onB)] : held(stands), want]));
  const now = await poll(async () => { await nudge(w1); await nudge(b.page); await sleep(300); return [(await copiesOf(w1, id)).slice(onA), (await copiesOf(b.page, id)).slice(onB)]; }, (rows) => rows.every((list) => list.length === copies), copies === 0 ? 1200 : 8000, 200);
  const right = now.ok && now.value.every((list) => list.every((copy) => same(held(copy), held(newest))));
  check(right, tag(copies === 0 ? `KEEP ${what}: no copy is kept, nothing was changed twice` : `${screen ? 'LOSS' : 'KEEP'} ${what}: the changed batch is kept as a copy on both devices`), JSON.stringify(now.value.map((list) => list.map(held))));
  check((await draftOf(w1)) === null, tag(`KEEP ${what}: the draft is gone after Save`));
}

// ---- every part by the maker, by the other side, by both and by neither, the change sent before the draft comes back ------
async function parts(ctx) {
  const { tag, w1, w2, base } = ctx;
  const NAMES = { churn: ['churn'], tasting: ['tasting'], both: ['churn', 'tasting'], nothing: [] };
  for (const maker of ['churn', 'tasting', 'both']) {
    for (const other of ['nothing', 'churn', 'tasting', 'both']) {
      await park(w1, base);
      const before = await batchOf(w1);
      const words = await keepCorrect(w2, base, NAMES[maker]);
      const newest = other === 'nothing' ? before : changed(before, NAMES[other]);
      if (other !== 'nothing') { await putBatch(w1, newest); await sent(w1); }
      await go(w1, base, X);
      await poll(() => penIsOpen(w1), Boolean, 5000, 50);
      const clash = inBoth(words, NAMES[other]).length;
      await finish(ctx, `the maker typed in ${maker}, the other side changed ${other}`, { before, newest, words, copies: clash ? 1 : 0, label: NAMES[other].every((part) => part in words) ? 'KEEP' : 'LOSS' });
    }
  }
  await goThisDevice(w1);
  const text = await poll(() => bodyText(w1), (body) => body.includes(CLASH), 8000);
  check(text.ok, tag(`LOSS This device lists the copies under To look at: "${CLASH}"`));
  check(/things? to look at/.test((await readBar(w1))?.words ?? ''), tag('LOSS and the bar says there are things to look at'), JSON.stringify(await readBar(w1)));
}

// ---- how the draft comes back --------------------------------------------------------------------------------------------
async function ways(ctx) {
  const { tag, w1, w2, base } = ctx;
  const cases = {
    'a press on a page that shows the old batch': async () => { await button(w1, 'Correct').click(); },
    'a press beside an open Rename': async () => { await button(w1, 'Correct').click(); },
    'a press for another pen': async () => { await button(w1, 'Next version').click(); },
    'the version\'s own address': async () => { await go(w1, base, VERSION); },
    'a reload of the window that typed': async () => { await w1.reload({ waitUntil: 'load' }); },
    'Back to the page': async () => { await w1.goBack(); await w1.waitForSelector('.notebook-recipe__name'); },
  };
  for (const [name, comeBack] of Object.entries(cases)) {
    await w1.setViewportSize(WIDE);
    await park(w1, base);
    await sent(w1);
    const before = await batchOf(w1);
    let words;
    if (name.startsWith('a press')) {
      await go(w1, base, X);
      if (name.includes('Rename')) { await button(w1, 'Rename').click(); await w1.getByLabel('Recipe name', { exact: true }).fill('Typed in Rename'); }
      words = await keepCorrect(w2, base, ['churn']);
    } else if (name.startsWith('a reload')) {
      await go(w1, base, X);
      await button(w1, 'Correct').click();
      await w1.locator(MACHINE).first().waitFor();
      words = await typeParts(w1, ['churn']);
    } else {
      words = await keepCorrect(w1, base, ['churn']);
      if (name.startsWith('Back')) { await go(w1, base, X); await poll(() => penIsOpen(w1), Boolean, 5000, 50); await w1.locator('.shell__brand a').click(); await sleep(500); }
    }
    // The put comes from the other window, as another window's Import does; window 1 is not told.
    await park(w2, base);
    const newest = changed(before, ['churn', 'tasting']);
    await putBatch(w2, newest);
    await sent(w2);
    await comeBack();
    await poll(() => penIsOpen(w1), Boolean, 6000, 50);
    await sleep(300);
    const want = due(before, newest, words);
    check(same(await shown(w1), want), tag(`LOSS ${name}: the draft comes back with the maker's churn and the newest tasting`), JSON.stringify([await shown(w1), want]));
    if (name.includes('Rename')) {
      check((await w1.getByLabel('Recipe name', { exact: true }).inputValue()) === 'Typed in Rename', tag(`KEEP ${name}: the typed name stands`));
      await w1.locator('.notebook-recipe__form').getByRole('button', { name: 'Cancel', exact: true }).click();
    }
    // The stored draft holds the parts as they are now, so a second return asks nothing again.
    await sleep(500);
    await w1.reload({ waitUntil: 'load' });
    await poll(() => penIsOpen(w1), Boolean, 6000, 50);
    await sleep(300);
    check(same(await shown(w1), want), tag(`LOSS ${name}: and a reload shows the same`), JSON.stringify(await shown(w1)));
    const copies = (await copiesOf(w1)).length;
    await save(w1);
    const stands = await level(ctx);
    check(same(held(stands), want), tag(`LOSS ${name}: Save batch keeps the newest tasting on both devices`), JSON.stringify([held(stands.onA ?? stands), want]));
    const now = await poll(async () => { await nudge(w1); await sleep(300); return (await copiesOf(w1)).length; }, (count) => count === copies + 1, 8000, 200);
    check(now.ok, tag(`LOSS ${name}: the churn that was replaced is kept as a copy`), `${now.value - copies}`);
  }
}

// ---- Cancel, and a draft that says what the batch says ------------------------------------------------------------------------
async function ending(ctx) {
  const { tag, w1, w2, base } = ctx;
  for (const other of [['tasting'], ['churn', 'tasting']]) {
    await park(w1, base);
    await keepCorrect(w2, base, ['churn']);
    const newest = changed(await batchOf(w1), other);
    await putBatch(w1, newest);
    await sent(w1);
    await go(w1, base, X);
    await poll(() => penIsOpen(w1), Boolean, 5000, 50);
    const copies = (await copiesOf(w1)).length;
    await cancel(w1);
    const stands = await level(ctx);
    check(sameRecord(stands, newest) && (await draftOf(w1)) === null && (await copiesOf(w1)).length === copies, tag(`KEEP Cancel with ${other.join(' and ')} changed: only the draft goes, both devices hold the newest batch and no copy is made`), JSON.stringify(held(stands)));
    const text = await bodyText(w1);
    check(held(newest).slice(0, 2).concat(newest.tasting.note).every((words) => text.includes(words)), tag(`KEEP Cancel with ${other.join(' and ')} changed: the page shows the newest batch`));
  }
  for (const other of [['churn'], ['churn', 'tasting']]) {
    await park(w1, base);
    const words = await keepCorrect(w2, base, ['churn']);
    const before = await batchOf(w1);
    const newest = other.includes('tasting') ? changed(before, ['tasting']) : structuredClone(before);
    newest.churn.atTheMachine = words.churn;
    await putBatch(w1, newest);
    await sent(w1);
    await go(w1, base, X);
    await poll(() => penIsOpen(w1), Boolean, 5000, 50);
    await sleep(600);
    check(same(await shown(w1), held(newest)), tag(`${other.includes('tasting') ? 'LOSS' : 'KEEP'} the batch already says the typed words (${other.join(' and ')} changed): the pen shows the newest batch`), JSON.stringify([await shown(w1), held(newest)]));
    check((await draftOf(w1)) === null, tag(`LOSS the batch already says the typed words (${other.join(' and ')} changed): no draft is left in the store`));
    await w1.keyboard.press('Escape');
    check((await poll(() => penIsOpen(w1), (open) => !open, 1500, 50)).ok, tag(`LOSS the batch already says the typed words (${other.join(' and ')} changed): Escape closes the pen`));
    if (await penIsOpen(w1)) await cancel(w1);
    await clearDrafts(w1);
  }
}

// ---- a tasting added or taken away -----------------------------------------------------------------------------------------------
async function tastings(ctx) {
  const { tag, w1, w2, base } = ctx;
  const untaste = (batch) => ({ ...structuredClone(batch), tasting: null, changed: new Date().toISOString() });
  const openRecordTasting = async (page) => {
    await page.setViewportSize(NARROW);
    await go(page, base, Y);
    await button(page, 'Record tasting').click();
    await page.locator(NOTE).first().waitFor();
  };
  const back = async (id) => { await w1.setViewportSize(WIDE); await go(w1, base, at(id)); await poll(() => penIsOpen(w1), Boolean, 5000, 50); await sleep(250); };

  // Record tasting's draft, the tasting typed: the churn changed on the other side, then a tasting added there too.
  for (const [other, copies] of [[['churn'], 0], [['tasting'], 1], [['churn', 'tasting'], 1]]) {
    await park(w1, base);
    await putBatch(w1, untaste(await batchOf(w1, Y_ID)));
    await sent(w1, Y_ID);
    const before = await batchOf(w1, Y_ID);
    await openRecordTasting(w2);
    const words = await typeParts(w2, ['tasting']);
    await park(w2, base);
    const newest = changed(before, other);
    await putBatch(w1, newest);
    await sent(w1, Y_ID);
    await back(Y_ID);
    await finish(ctx, `Record tasting typed, the other side changed ${other.join(' and ')}`, { before, newest, words, copies, id: Y_ID, label: other.includes('churn') ? 'LOSS' : 'KEEP' });
  }
  // Record tasting's draft with words in At the machine only, and the tasting added on the other side.
  await park(w1, base);
  await putBatch(w1, untaste(await batchOf(w1, Y_ID)));
  await sent(w1, Y_ID);
  let before = await batchOf(w1, Y_ID);
  await openRecordTasting(w2);
  let words = await typeParts(w2, ['churn']);
  await park(w2, base);
  let newest = changed(before, ['tasting']);
  await putBatch(w1, newest);
  await sent(w1, Y_ID);
  await back(Y_ID);
  await finish(ctx, 'Record tasting with only the churn typed, a tasting added on the other side', { before, newest, words, copies: 0, id: Y_ID });

  // Correct's draft: the churn typed, the tasting taken away on the other side.
  await park(w1, base);
  await putBatch(w1, changed(await batchOf(w1, Y_ID), ['tasting']));
  await sent(w1, Y_ID);
  before = await batchOf(w1, Y_ID);
  words = await keepCorrect(w2, base, ['churn'], Y_ID);
  newest = untaste(before);
  await putBatch(w1, newest);
  await sent(w1, Y_ID);
  await back(Y_ID);
  await finish(ctx, 'Correct typed in the churn, the tasting removed on the other side', { before, newest, words, copies: 0, id: Y_ID });

  // Correct's draft: the tasting typed, the tasting taken away on the other side. The maker's tasting stands.
  await park(w1, base);
  await putBatch(w1, changed(await batchOf(w1, Y_ID), ['tasting']));
  await sent(w1, Y_ID);
  before = await batchOf(w1, Y_ID);
  words = await keepCorrect(w2, base, ['tasting'], Y_ID);
  newest = untaste(before);
  await putBatch(w1, newest);
  await sent(w1, Y_ID);
  await back(Y_ID);
  await finish(ctx, 'Correct typed in the tasting, the tasting removed on the other side', { before, newest, words, copies: 1, id: Y_ID, label: 'KEEP' });

  // Correct's draft: Remove tasting, and the churn changed on the other side.
  await park(w1, base);
  await putBatch(w1, changed(await batchOf(w1, Y_ID), ['tasting']));
  await sent(w1, Y_ID);
  before = await batchOf(w1, Y_ID);
  await go(w2, base, Y);
  await button(w2, 'Correct').click();
  await button(w2, 'Remove tasting').click();
  await sleep(500);
  await park(w2, base);
  newest = changed(before, ['churn']);
  await putBatch(w1, newest);
  await sent(w1, Y_ID);
  await back(Y_ID);
  check(same(await shown(w1), [held(newest)[0], held(newest)[1], null, null]), tag('LOSS Remove tasting kept, the churn changed on the other side: the tasting stays removed and the churn is the newest'), JSON.stringify(await shown(w1)));
  await save(w1);
  const stands = await level(ctx, Y_ID);
  check(same(held(stands), [held(newest)[0], held(newest)[1], null, null]), tag('LOSS Remove tasting kept, the churn changed on the other side: Save batch removes the tasting and keeps the newest churn on both devices'), JSON.stringify(held(stands.onA ?? stands)));
}

// ---- every field the pen has, on the batch with a scale and a problem of its own ---------------------------------------------------
async function fields(ctx) {
  const { tag, w1, w2, base } = ctx;
  await park(w1, base);
  const all = (await readDb(w1, ['batches'])).stores.batches;
  const own = all.find((batch) => batch.snapshot.declaredAxes.length > 0);
  const version = (await readDb(w1, ['versions'])).stores.versions.find((entry) => entry.id === own.versionId);
  const address = `/notebook/${version.recipeId}/${version.id}/batch/${own.id}`;
  const problem = own.snapshot.declaredFlaws[0];
  const axis = own.snapshot.declaredAxes[0].key;
  const row = own.snapshot.rows[0];
  const step = String(version.method[0].n);
  const keep = async (selector, words) => {
    await go(w2, base, address);
    await button(w2, 'Correct').click();
    await w2.locator(selector).first().fill(words);
    await sleep(500);
    await park(w2, base);
  };
  // The tasting typed, every kind of churn field changed on the other side.
  let words = mark('maker', 'own');
  await keep(NOTE, words);
  let newest = structuredClone(await batchOf(w1, own.id));
  Object.assign(newest.churn, { churnDate: '2026-10-09', asMade: { [row.id]: row.portions.map((_, i) => 12.5 + i) }, stepChanges: { [step]: { struck: true, line: 'other step' } }, ingredientNotes: 'other ingredients', outOfMachineTempC: -7.5, exitConsistency: null, airiness: null, atDraw: null });
  await putBatch(w1, newest);
  await sent(w1, own.id);
  await go(w1, base, address);
  await poll(() => penIsOpen(w1), Boolean, 5000, 50);
  await save(w1);
  let stands = await level(ctx, own.id);
  check(sameRecord(stands.churn ?? null, newest.churn) && stands.tasting?.note === words, tag('LOSS the tasting typed; the churn date, an as-made weight, a step, the ingredient notes and a reading changed on the other side: all stand on both devices'), JSON.stringify(stands.churn ?? stands.onA?.churn));
  // The churn typed, the recipe's own scale and problem marked on the other side.
  words = mark('maker', 'own');
  await park(w1, base);
  await keep(MACHINE, words);
  newest = structuredClone(await batchOf(w1, own.id));
  newest.tasting = { ...newest.tasting, marks: { ...newest.tasting.marks, [axis]: 3 }, declaredDefects: [problem], defects: [own.snapshot.coreProblems[0]], fromFreezer: null };
  await putBatch(w1, newest);
  await sent(w1, own.id);
  await go(w1, base, address);
  await poll(() => penIsOpen(w1), Boolean, 5000, 50);
  await save(w1);
  stands = await level(ctx, own.id);
  check(sameRecord(stands.tasting ?? null, newest.tasting) && stands.churn?.atTheMachine === words, tag(`LOSS the churn typed; the recipe's own scale "${axis}" and problem "${problem}" marked on the other side: all stand on both devices`), JSON.stringify(stands.tasting ?? stands.onA?.tasting));
}

// ---- not sent, and offline ----------------------------------------------------------------------------------------------------------
async function offline(ctx) {
  const { tag, w1, w2, base, context } = ctx;
  const line = await offlineApi(context);
  // The other window's change was sent; the draft comes back and is saved with no connection.
  await park(w1, base);
  let before = await batchOf(w1);
  let words = await keepCorrect(w2, base, ['churn']);
  let newest = changed(before, ['churn', 'tasting']);
  await putBatch(w1, newest);
  await sent(w1);
  await line.on();
  await go(w1, base, X);
  await poll(() => penIsOpen(w1), Boolean, 5000, 50);
  let want = due(before, newest, words);
  let copies = (await copiesOf(w1)).length;
  await save(w1);
  check(same(held(await batchOf(w1)), want), tag('LOSS offline, the change sent before: Save batch keeps the maker\'s churn and the newest tasting on this device'), JSON.stringify([held(await batchOf(w1)), want]));
  await line.off();
  let stands = await level(ctx);
  check(same(held(stands), want), tag('LOSS offline, the change sent before: back online both devices hold the same'), JSON.stringify(held(stands.onA ?? stands)));
  check((await poll(async () => { await nudge(w1); await sleep(300); return (await copiesOf(w1)).length; }, (count) => count === copies + 1, 8000, 200)).ok, tag('LOSS offline, the change sent before: back online the churn that was replaced is kept as a copy'));

  // The other window's change has not been sent either.
  for (const other of [['tasting'], ['churn', 'tasting']]) {
    await park(w1, base);
    before = await batchOf(w1);
    words = await keepCorrect(w2, base, ['churn']);
    await line.on();
    await sleep(300);
    newest = changed(before, other);
    await putBatch(w1, newest);
    await go(w1, base, X);
    await poll(() => penIsOpen(w1), Boolean, 5000, 50);
    want = due(before, newest, words);
    check(same(await shown(w1), want), tag(`LOSS offline, ${other.join(' and ')} changed and not sent: the draft comes back with the newest tasting`), JSON.stringify([await shown(w1), want]));
    copies = (await copiesOf(w1)).length;
    await save(w1);
    check(same(held(await batchOf(w1)), want), tag(`LOSS offline, ${other.join(' and ')} changed and not sent: Save batch keeps it on this device`), JSON.stringify(held(await batchOf(w1))));
    await line.off();
    stands = await level(ctx);
    check(same(held(stands), want), tag(`LOSS offline, ${other.join(' and ')} changed and not sent: back online both devices hold it`), JSON.stringify(held(stands.onA ?? stands)));
    await sleep(800);
    console.log(`INFO ${tag(`offline, ${other.join(' and ')} changed and not sent: copies kept ${(await copiesOf(w1)).length - copies}`)}`);
  }
}

// ---- another device's change: it waits behind the draft, as for an open pen (SYNC-06, D-10) ---------------------------------------------
async function device(ctx) {
  const { tag, w1, w2, b, base } = ctx;
  for (const [maker, other, end] of [['churn', 'tasting', 'Save'], ['churn', 'churn', 'Save'], ['tasting', 'churn', 'Save'], ['churn', 'tasting', 'Cancel']]) {
    await park(w1, base);
    await sent(w1);
    await level(ctx);
    const before = await batchOf(w1);
    const words = await keepCorrect(w2, base, [maker]);
    await park(b.page, base);
    const newest = changed(before, [other]);
    await putBatch(b.page, newest);
    await sent(b.page);
    const waits = await poll(async () => { await nudge(w1); await sleep(300); return ((await readDb(w1, ['syncMeta'])).stores.syncMeta ?? []).find((row) => row.key === `batches:${X_ID}`)?.incoming ?? null; }, Boolean, 15000, 200);
    const what = `another device changed the ${other}, the maker typed in the ${maker}`;
    check(waits.ok && sameRecord(await batchOf(w1), before), tag(`KEEP ${what}: the change waits behind the draft`));
    await go(w1, base, X);
    await poll(() => penIsOpen(w1), Boolean, 5000, 50);
    check(same(await shown(w1), due(before, before, words)), tag(`KEEP ${what}: the draft comes back as it was typed`), JSON.stringify(await shown(w1)));
    if (end === 'Cancel') {
      await cancel(w1);
      const stands = await level(ctx);
      check(sameRecord(stands, newest), tag(`KEEP ${what}: Cancel, and the change lands`), JSON.stringify(held(stands.onA ?? stands)));
      continue;
    }
    await finish(ctx, what, { before, newest, words, copies: maker === other ? 1 : 0, screen: false, label: 'KEEP' });
  }
}

// ---- a real file imported in the other window ---------------------------------------------------------------------------------------------
async function file(ctx) {
  const { tag, engine, w1, w2, base } = ctx;
  await w1.setViewportSize(WIDE); await w2.setViewportSize(WIDE);
  await park(w1, base);
  await sent(w1);
  const before = await batchOf(w1);
  await go(w1, base, X);
  await button(w1, 'Correct').click();
  await w1.locator(MACHINE).first().waitFor();
  const words = await typeParts(w1, ['churn']);
  await w1.locator('.shell__brand a').click();
  await sleep(400);
  await w2.goto(`${base}/`, { waitUntil: 'load' });
  await w2.waitForSelector('.shell');
  const exported = await exportFile(w2, `62h-${engine}.json`);
  const content = JSON.parse(readFileSync(exported, 'utf8'));
  const newest = changed(before, ['churn', 'tasting']);
  content.batches = content.batches.map((batch) => (batch.id === X_ID ? newest : batch));
  writeFileSync(exported, JSON.stringify(content));
  await importFile(w2, exported);
  const landed = await poll(() => batchOf(w1), (batch) => sameRecord(batch, newest), 10000);
  check(landed.ok && (await draftOf(w1)) !== null, tag('KEEP a file imported in the other window replaces the batch and leaves the draft'));
  await sent(w2);
  await w1.getByRole('link', { name: 'Go to draft', exact: true }).first().click();
  await poll(() => penIsOpen(w1), Boolean, 6000, 50);
  await sleep(300);
  await finish(ctx, 'a file imported in the other window, then Go to draft', { before, newest, words, copies: 1 });
}

// ---- the LAN preview: no central store and no Web Locks, so two windows can each have a pen --------------------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const serveFiles = (dir) => new Promise((resolve) => {
  const server = http.createServer((request, response) => {
    const asked = path.join(dir, path.normalize(new URL(request.url, 'http://x').pathname));
    const found = existsSync(asked) && statSync(asked).isFile() ? asked : path.join(dir, 'index.html');
    response.setHeader('content-type', TYPES[path.extname(found)] ?? 'application/octet-stream');
    response.end(readFileSync(found));
  });
  server.listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
});
async function lan({ tag, browser }) {
  const dir = process.env.PROBE_PLAIN;
  if (!dir || !existsSync(path.join(dir, 'index.html'))) { fail(tag('PROBE_PLAIN names no build')); return; }
  const site = await serveFiles(dir);
  const context = await browser.newContext({ viewport: WIDE, ...(browser.browserType().name() === 'webkit' ? { serviceWorkers: 'block' } : {}) });
  try {
    // A page reached over the LAN is no secure context, and has no Web Locks.
    await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }));
    const w1 = await context.newPage(); const w2 = await context.newPage();
    for (const page of [w1, w2]) page.setDefaultTimeout(8000);
    await go(w1, site.base, X);
    await setUp(w1);
    for (const other of ['tasting', 'churn']) {
      await go(w1, site.base, X); await go(w2, site.base, X);
      const before = await batchOf(w1);
      await button(w1, 'Correct').click(); await button(w2, 'Correct').click();
      await w1.locator(MACHINE).first().waitFor(); await w2.locator(MACHINE).first().waitFor();
      const theirs = await typeParts(w2, [other]);
      await save(w2);
      const newest = await batchOf(w2);
      const words = await typeParts(w1, ['churn']);
      await w1.reload({ waitUntil: 'load' });
      await poll(() => penIsOpen(w1), Boolean, 6000, 50);
      await sleep(250);
      const want = due(before, newest, words);
      const label = other === 'tasting' ? 'LOSS' : 'KEEP';
      check(same(await shown(w1), want), tag(`${label} the LAN preview, the other window's own Save changed the ${other}: a reload brings the draft back with the churn typed and the newest tasting`), JSON.stringify([await shown(w1), want]));
      await save(w1);
      check(same(held(await batchOf(w1)), want), tag(`${label} the LAN preview, the other window's own Save changed the ${other}: Save batch keeps both`), JSON.stringify([held(await batchOf(w1)), want, theirs]));
    }
  } finally { await context.close(); site.close(); }
}

// A tasting on batch 1 and a second, untasted batch, put into the device's own database.
async function setUp(page) {
  const batch = await batchOf(page);
  await writes(page, ['batches'], [
    ['batches', { ...batch, churn: { ...batch.churn, churnDate: '2026-12-01', nextTimeNote: 'the first next time' }, tasting: { ...BLANK_TASTING, note: 'the first tasting', tastedDate: '2026-12-02' } }],
    ['batches', { ...batch, id: Y_ID, churn: { ...batch.churn, churnDate: '2026-12-20', atTheMachine: 'the second batch' }, tasting: null }],
  ]);
}

const STEPS = { parts, ways, ending, tastings, fields, offline, device, file, lan };
for (const [engine, launcher, options] of ENGINES) {
  const tag = (line) => `${engine} ${line}`;
  let entry = null; let browser = null;
  try {
    entry = await startEntry(`62h-${engine}`, DIST, await freePort());
    browser = await launcher.launch(options);
    const { a, b } = await joinPair(browser, entry.base);
    const ctx = { tag, engine, browser, base: entry.base, context: a.context, b, w1: a.page, w2: await a.context.newPage() };
    for (const page of [ctx.w1, ctx.w2, b.page]) page.setDefaultTimeout(8000);
    await park(ctx.w1, ctx.base); await park(ctx.w2, ctx.base); await park(b.page, ctx.base);
    await setUp(ctx.w1);
    await level(ctx, X_ID); await level(ctx, Y_ID);
    for (const [name, step] of Object.entries(STEPS)) {
      if (PARTS && !PARTS.includes(name)) continue;
      const started = Date.now();
      try {
        await step(ctx);
      } catch (error) {
        fail(tag(`probe threw in ${name}: ${String(error.stack ?? error.message).split('\n').slice(0, 6).join(' / ')}`));
      }
      await (await offlineApi(ctx.context)).off();
      await ctx.w1.setViewportSize(WIDE); await ctx.w2.setViewportSize(WIDE);
      await park(ctx.w1, ctx.base); await park(ctx.w2, ctx.base); await park(b.page, ctx.base);
      await clearDrafts(ctx.w1);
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
