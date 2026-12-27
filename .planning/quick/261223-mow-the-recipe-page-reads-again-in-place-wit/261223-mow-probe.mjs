// 261223-mow: the recipe page reads again in place. Walked with two windows of one device and a second device: device A
// has window 1 (reads the page) and window 2 (acts), device B changes things elsewhere. The site, the devices and the
// page helpers are the phase 17 walk's (17-sync-walk.mjs), imported and not changed: a local dev entry on a free
// 127.0.0.1 port with a local D1, seeded recipes and made-up words.
//
// Lines: PLACE is what the remount lost (fails on a build without the change), KEEP is what must stay as it was (passes
// on both builds), FRESH is that a pen asked for while a read is out opens on what the read brings (passes with the
// remount, where the page was blank then, and fails on a build that reads in place without the wait).
//
// Usage from the repo root, about two minutes an engine, one engine at a time. PROBE_DIST is a scratch build made with
// SPRINKLES_CENTRAL=on, never app/dist; TMPDIR keeps the walk's scratch sites in a folder of the caller's.
//   TMPDIR=<scratch> PROBE_DIST=<scratch build> WRANGLER=app/node_modules/.bin/wrangler \
//     node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=webkit|chrome
// It ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1).
//
// The engines are Playwright WebKit and the installed Google Chrome on the Mac. Nothing here is device-verified.
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { DIST, check, fail, freePort, joinPair, nudge, openPen, openRecipe, poll, readDb, readNotice, recipeName, renameRecipe, saveOverWithGrams, sleep, startEntry, stopEntry, tally, waitBar } = walk;
const ONLY = process.argv.slice(2).find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].filter(([name]) => !ONLY || ONLY === name);

const R = 'standard-base';
const V = 'standard-base-v2';
const V1 = 'standard-base-v1';
const KEPT = 'Draft kept. Cancel discards it.';
const UPDATED = 'Updated from another device.';
const ERROR = 'Couldn’t open your recipes. Try reloading.';
const WHY = 'textarea[aria-label="Why"]';
const NARROW = { width: 393, height: 852 };
const WIDE = { width: 1366, height: 1024 };
const TURNED = { width: 1024, height: 1366 };

const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const draftOf = async (page) => ((await readDb(page, ['drafts'])).stores.drafts ?? []).find((row) => row.versionId === V) ?? null;
const cancelButton = (page) => page.getByRole('button', { name: 'Cancel', exact: true }).first();
const penIsOpen = async (page) => (await page.getByRole('button', { name: 'Cancel', exact: true }).count()) > 0;
const closeAnyPen = async (page) => { if (await penIsOpen(page)) { await cancelButton(page).click(); await sleep(500); } };
const draftLine = (page) => page.evaluate(() => document.querySelector('.notebook-version__draft')?.textContent ?? null);
const recordAct = (page) => page.evaluate(() => document.querySelector('.notebook-version__acts .notebook-action')?.textContent.trim() ?? null);
const errorLine = (page) => page.evaluate(() => document.querySelector('.not-found')?.textContent ?? null);

const snap = (page) => page.evaluate(() => {
  const active = document.activeElement;
  let inner = 0;
  for (const el of document.querySelectorAll('*')) if (el.scrollTop > inner) inner = el.scrollTop;
  return {
    y: Math.round(Math.max(window.scrollY, inner)),
    folds: [...document.querySelectorAll('.notebook [aria-expanded]')].map((e) => `${(e.textContent || '').trim().slice(0, 14)}=${e.getAttribute('aria-expanded')}`).join('|'),
    page: document.querySelector('.notebook')?.__probe === 'page',
    focused: active?.__probe === 'focused',
    active: !active || active === document.body ? 'BODY' : `${active.tagName}:${(active.getAttribute('aria-label') || active.textContent || '').trim().slice(0, 30)}`,
  };
});

// Two folds closed, focus on one control, the page scrolled, and the page's root and that control marked.
async function arrange(page, focusOn, y = 500) {
  await page.evaluate(() => {
    for (const fold of [...document.querySelectorAll('.notebook [aria-expanded="true"]')].slice(0, 2)) fold.click();
  });
  await sleep(300);
  await page.evaluate(({ focusOn: words, y: top }) => {
    const target = words === 'Search'
      ? document.querySelector('a[href="/search"]')
      : [...document.querySelectorAll('.notebook button')].find((button) => button.textContent.trim() === words);
    target?.focus({ preventScroll: true });
    if (target) target.__probe = 'focused';
    const scroller = [...document.querySelectorAll('*')].find((el) => el.scrollHeight > el.clientHeight + 200 && getComputedStyle(el).overflowY !== 'visible' && el !== document.documentElement && el !== document.body);
    if (scroller) scroller.scrollTop = top;
    window.scrollTo(0, top);
    document.querySelector('.notebook').__probe = 'page';
  }, { focusOn, y });
  await sleep(300);
}

let serial = 0;

// B renames once device A's own changes are sent and B shows them, so no clash is made.
async function renameOnB({ w1, b, base }, name) {
  await waitBar(w1, 'Up to date', 20000);
  const current = await recipeName(w1);
  await openRecipe(b.page, base, R, V);
  await nudge(b.page);
  await poll(() => recipeName(b.page), (shown) => shown === current, 20000, 100);
  await renameRecipe(b.page, name);
  // A Save made while B's own run is going can leave the bar reading Up to date for a moment, so the count comes first.
  await sleep(700);
  await waitBar(b.page, 'Up to date', 20000);
}

const TRIGGERS = {
  "another window's Save": { notice: '', change: async ({ w2 }, name) => renameRecipe(w2, name) },
  "another device's change": { notice: UPDATED, change: async (ctx, name) => { await renameOnB(ctx, name); await nudge(ctx.w1); } },
};

// The change lands on `page`: what stood before it and after it.
async function land(ctx, page, trigger) {
  const name = `Read again ${(serial += 1)}`;
  const before = await snap(page);
  await trigger.change(ctx, name);
  const shown = await poll(() => recipeName(page), (value) => value === name, 20000, 30);
  const notices = [];
  for (let i = 0; i < 12; i += 1) { notices.push(await readNotice(page)); await sleep(100); }
  return { name, before, after: await snap(page), shown: shown.ok, notices: [...new Set(notices)] };
}

async function place(ctx, triggerName) {
  const { tag, w1, w2, base } = ctx;
  const trigger = TRIGGERS[triggerName];
  await openRecipe(w2, base, R, V);

  await openRecipe(w1, base, R, V); await sleep(500);
  await arrange(w1, 'Next version');
  let seen = await land(ctx, w1, trigger);
  const on = `${triggerName}, focus on Next version:`;
  check(seen.shown && seen.before.y > 300 && seen.before.focused, tag(`KEEP ${on} (set-up) the page is scrolled and shows the new name after the change`), JSON.stringify(seen));
  check(Math.abs(seen.after.y - seen.before.y) <= 2, tag(`PLACE ${on} the scroll place is kept`), `${seen.before.y} -> ${seen.after.y}`);
  check(seen.after.folds === seen.before.folds, tag(`PLACE ${on} the folds are kept`), `${seen.before.folds} -> ${seen.after.folds}`);
  check(seen.after.page, tag(`PLACE ${on} it is the same page in the document`));
  check(seen.after.focused, tag(`PLACE ${on} focus is on the same control`), seen.after.active);
  check(seen.notices.includes(trigger.notice) && (trigger.notice !== '' || seen.notices.length === 1), tag(`KEEP ${on} the notice is ${trigger.notice === '' ? 'empty' : `"${trigger.notice}"`}`), JSON.stringify(seen.notices));

  // 261226-tit: the iPad turned and turned back. The sections he closed stay closed.
  const kept = await snap(w1);
  await w1.setViewportSize(TURNED); await sleep(600);
  await w1.setViewportSize(WIDE); await sleep(600);
  const turned = await snap(w1);
  check(turned.folds === kept.folds && /=false/.test(turned.folds), tag(`PLACE ${on} the folds are kept over a turn to 1024 and back`), `${kept.folds} -> ${turned.folds}`);

  await openRecipe(w1, base, R, V1); await sleep(400);
  await w1.locator('.notebook-history a').first().click(); await sleep(800);
  const arrived = await w1.evaluate(() => ({ path: location.pathname, state: history.state?.usr ?? null }));
  await arrange(w1, 'Search');
  seen = await land(ctx, w1, trigger);
  const bar = `${triggerName}, page reached by a History link, focus on Search in the bar:`;
  check(seen.shown && arrived.state?.focusVersion === true && seen.before.focused, tag(`KEEP ${bar} (set-up) the page came by the link and shows the new name`), JSON.stringify([arrived, seen]));
  check(seen.after.focused, tag(`PLACE ${bar} focus stays on Search`), seen.after.active);
  check(Math.abs(seen.after.y - seen.before.y) <= 2, tag(`PLACE ${bar} the scroll place is kept`), `${seen.before.y} -> ${seen.after.y}`);
}

// Window 2 has a pen open with typed words and saves a Rename.
async function otherPen(ctx) {
  const { tag, w1, w2, base } = ctx;
  await openRecipe(w1, base, R, V); await sleep(500);
  await openPen(w2, base, R, V);
  await w2.locator(WHY).fill('typed in window 2'); await sleep(700);
  const kept = await draftOf(w2);
  await arrange(w1, 'Next version');
  const seen = await land(ctx, w1, TRIGGERS["another window's Save"]);
  await sleep(500);
  check(seen.shown && !(await penIsOpen(w1)), tag('KEEP window 2 has a pen open and saves a Rename: no pen opens in window 1'));
  check(kept !== null && same(await draftOf(w1), kept), tag('KEEP window 2 has a pen open and saves a Rename: its draft row is as it wrote it'));
  check(!seen.notices.includes(KEPT), tag(`KEEP window 2 has a pen open and saves a Rename: window 1 does not say "${KEPT}"`), JSON.stringify(seen.notices));
  check(Math.abs(seen.after.y - seen.before.y) <= 2, tag('PLACE window 2 has a pen open and saves a Rename: the scroll place is kept'), `${seen.before.y} -> ${seen.after.y}`);
  await closeAnyPen(w2);
}

// A change under window 1's own pen, then Cancel.
async function ownPen(ctx) {
  const { tag, w1, base } = ctx;
  await openPen(w1, base, R, V);
  await w1.locator(WHY).fill('typed in window 1'); await sleep(700);
  const old = await recipeName(w1);
  const name = `Read again ${(serial += 1)}`;
  await renameOnB(ctx, name);
  await nudge(w1); await sleep(2500);
  check((await w1.locator(WHY).inputValue()) === 'typed in window 1' && (await recipeName(w1)) === old, tag('KEEP a change under this window\'s pen: the words and the page stay'));
  await cancelButton(w1).click();
  const notice = await poll(() => readNotice(w1), (text) => text === UPDATED, 6000, 30);
  const shown = await poll(() => recipeName(w1), (value) => value === name, 10000, 50);
  await sleep(500);
  const after = await snap(w1);
  check(shown.ok && notice.ok && !(await penIsOpen(w1)), tag(`KEEP after Cancel the change shows with "${UPDATED}" and no pen is open`), JSON.stringify([shown.value, notice.value]));
  check(after.active === 'BUTTON:Next version', tag('KEEP after Cancel focus is on Next version'), after.active);
}

// A draft of this window's own kept on another version: named on the page, and opened only by its link.
async function keptDraft(ctx) {
  const { tag, w1, base } = ctx;
  await openPen(w1, base, R, V);
  await w1.locator(WHY).fill('kept by window 1'); await sleep(700);
  const kept = await draftOf(w1);
  await openRecipe(w1, base, R, V1); await sleep(500);
  const line = await draftLine(w1);
  const seen = await land(ctx, w1, TRIGGERS["another window's Save"]);
  check(seen.shown && line !== null && (await draftLine(w1)) === line && !(await penIsOpen(w1)) && same(await draftOf(w1), kept), tag('KEEP a draft kept on another version is still named after a re-read, unopened and unchanged'), JSON.stringify([line, await draftLine(w1)]));
  await w1.locator('.notebook-version__draft a').click();
  const back = await poll(() => w1.locator(WHY).inputValue({ timeout: 500 }), (value) => value === 'kept by window 1', 8000, 100);
  check(back.ok && (await readNotice(w1)) === KEPT, tag(`KEEP its link opens it with "${KEPT}"`), JSON.stringify(back.value));
  await closeAnyPen(w1);
}

async function narrow(ctx) {
  const { tag, w2, base, context } = ctx;
  const page = await context.newPage();
  await page.setViewportSize(NARROW);
  await openRecipe(w2, base, R, V);
  await openRecipe(page, base, R, V); await sleep(500);
  await arrange(page, 'Rename', 400);
  let seen = await land(ctx, page, TRIGGERS["another window's Save"]);
  check(seen.shown && Math.abs(seen.after.y - seen.before.y) <= 2 && seen.after.focused && seen.after.folds === seen.before.folds, tag('PLACE at 393 the scroll place, the folds and focus are kept'), JSON.stringify([seen.before, seen.after]));

  // window 2 keeps a plan: the record act that had focus goes, the page is not scrolled by it. The page hears of the plan
  // as it is typed (17.1-02), so the act takes focus, and is read, before window 2 types.
  const act = await recordAct(page);
  await arrange(page, act, 0);
  const before = await snap(page);
  await openPen(w2, base, R, V);
  await w2.locator(WHY).fill('a plan'); await sleep(700);
  seen = await land(ctx, page, TRIGGERS["another window's Save"]);
  check(seen.shown && (await draftLine(page)) !== null && (await recordAct(page)) === null && !(await penIsOpen(page)), tag('KEEP at 393 a plan kept since the page opened is held shut after a re-read, with no record act'), JSON.stringify([await draftLine(page), await recordAct(page)]));
  check(before.focused && seen.after.active.startsWith('H2:Version'), tag('KEEP at 393 focus on the record act that went is on the version heading'), seen.after.active);
  // window 2 cancels the plan: it is held no more
  await cancelButton(w2).click(); await sleep(600);
  seen = await land(ctx, page, TRIGGERS["another window's Save"]);
  check(seen.shown && (await draftLine(page)) === null && (await recordAct(page)) === act, tag('KEEP at 393 a held plan window 2 has cancelled is held no more after a re-read'), JSON.stringify([await draftLine(page), await recordAct(page)]));
  await page.setViewportSize(WIDE); await sleep(1000);
  check(!(await penIsOpen(page)), tag('KEEP widening that window opens no pen'));
  await page.close();
}

// Window 1's next read of its version's batches (the one read by the by-version index, which only the page makes) hands
// its answer over `ms` later, or fails when `ms` is null.
const holdNextRead = (page, ms) => page.evaluate((length) => {
  const real = IDBIndex.prototype.getAll;
  IDBIndex.prototype.getAll = function getAll(...args) {
    if (this.name !== 'by-version') return real.apply(this, args);
    IDBIndex.prototype.getAll = real;
    if (length === null) throw new DOMException('made to fail by the probe', 'UnknownError');
    const request = real.apply(this, args);
    const listen = request.addEventListener.bind(request);
    request.addEventListener = (type, listener) => listen(type, (event) => setTimeout(() => listener(event), length));
    return request;
  };
}, ms);

async function lateRead(ctx) {
  const { tag, w1, w2, base } = ctx;
  await openRecipe(w2, base, R, V);
  await openRecipe(w1, base, R, V); await sleep(500);
  const old = await recipeName(w1);
  await holdNextRead(w1, 4000);
  const name = `Read again ${(serial += 1)}`;
  await renameRecipe(w2, name);
  await sleep(500);
  const stands = (await recipeName(w1)) === old;
  check(stands, tag('PLACE while a slow read is out the page stands as it was'), JSON.stringify(await recipeName(w1)));
  if (stands) {
    // A pen no longer opens while a read is out (the last case), so what can be open over one is the Rename form.
    const field = w1.locator('textarea[aria-label="Recipe name"]');
    await w1.getByRole('button', { name: 'Rename', exact: true }).click();
    await field.fill('typed over a slow read');
    await sleep(5000);
    check((await field.inputValue()) === 'typed over a slow read', tag('PLACE a Rename opened while the read was out: the read is not taken under it'));
    await cancelButton(w1).click();
    const shown = await poll(() => recipeName(w1), (value) => value === name, 8000, 50);
    check(shown.ok, tag('PLACE the page reads once more when the form closes'), JSON.stringify(shown.value));
  }
  await closeAnyPen(w1);
}

async function failedRead(ctx) {
  const { tag, w1, w2, base } = ctx;
  await openRecipe(w2, base, R, V);
  await openRecipe(w1, base, R, V); await sleep(500);
  await holdNextRead(w1, null);
  await renameRecipe(w2, `Read again ${(serial += 1)}`);
  const said = await poll(() => errorLine(w1), (text) => text === ERROR, 8000, 50);
  check(said.ok, tag(`KEEP a re-read that fails with nothing open says "${ERROR}"`), JSON.stringify(said.value));
  const seen = await land(ctx, w1, TRIGGERS["another window's Save"]);
  check(seen.shown && (await errorLine(w1)) === null, tag('KEEP the next change brings the page back'), JSON.stringify(await errorLine(w1)));
}

// Device B saves another sucrose figure over the version while window 1's read of it is slow, and Next version is
// pressed as soon as window 1 says it was updated.
async function gramUnderSlowRead(ctx) {
  const { tag, w1, b, base } = ctx;
  await openRecipe(w1, base, R, V); await sleep(500);
  await waitBar(w1, 'Up to date', 20000);
  await openRecipe(b.page, base, R, V);
  await nudge(b.page); await sleep(1500);
  await holdNextRead(w1, 4000);
  await saveOverWithGrams(b.page, base, 91);
  await waitBar(b.page, 'Up to date', 20000);
  await nudge(w1);
  const said = await poll(() => readNotice(w1), (text) => text === UPDATED, 20000, 20);
  await w1.getByRole('button', { name: 'Next version', exact: true }).click();
  const field = w1.getByLabel('Sucrose, grams', { exact: true });
  await field.waitFor({ timeout: 15000 });
  const inPen = await field.inputValue();
  check(said.ok && inPen === '91', tag('FRESH Next version pressed while device B\'s new gram figure is being read: the pen shows the new figure'), JSON.stringify([said.value, inPen]));
  await closeAnyPen(w1);
}

for (const [engine, launcher, options] of ENGINES) {
  const tag = (line) => `${engine} ${line}`;
  let entry = null; let browser = null;
  try {
    entry = await startEntry(`mow-${engine}`, DIST, await freePort());
    browser = await launcher.launch(options);
    const { a, b } = await joinPair(browser, entry.base);
    const ctx = { tag, base: entry.base, context: a.context, b, w1: a.page, w2: await a.context.newPage() };
    for (const triggerName of Object.keys(TRIGGERS)) await place(ctx, triggerName);
    await otherPen(ctx);
    await ownPen(ctx);
    await keptDraft(ctx);
    await narrow(ctx);
    await lateRead(ctx);
    await failedRead(ctx);
    await gramUnderSlowRead(ctx);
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
