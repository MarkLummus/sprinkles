// 261224-b6t: a next version keeps its parent as it was made from (bug-next-version-parent-changes-under-it). What
// needs a real browser and no more: the three recorded steps on two devices and what each device then shows (the
// version page, Show changes, To look at), and one send whose reply is cut off. The rules are in the Vitest files.
//
// The site, the two devices and the page helpers are the phase 17 walk's (17-sync-walk.mjs), imported and not changed:
// a local dev entry on a free 127.0.0.1 port with a local D1 and the seeded recipes. The entry runs the Worker of the
// working tree, so the reading on the unchanged code is taken before app/worker is touched, not with an older build.
//
// LOSS lines fail on the unchanged code; KEEP lines pass on both; INFO is a reading and no check.
// Usage from the repo root, one engine at a time. PROBE_DIST is a scratch build made with SPRINKLES_CENTRAL=on, never
// app/dist; TMPDIR keeps the walk's scratch sites in a folder of the caller's.
//   TMPDIR=<scratch> PROBE_DIST=<scratch build> WRANGLER=app/node_modules/.bin/wrangler node <this file> --engine=webkit|chrome
// Ends "PROBE PASS <n> checks" (exit 0) or "PROBE FAIL <m> lines, <n> passed" (exit 1). Playwright WebKit and the
// installed Chrome on the Mac; nothing here is device-verified.
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import * as walk from '../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs';

const { DIST, bodyText, check, freePort, goThisDevice, joinPair, nudge, openRecipe, poll, readBar, readDb, readNotice, saveOverWithGrams, settled, sleep, startEntry, stopEntry, tally, waitBar } = walk;
const ONLY = process.argv.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ENGINES = [['webkit', webkit, {}], ['chrome', chromium, { channel: 'chrome' }]].filter(([name]) => !ONLY || ONLY === name);

const LATE = 'Edit arrived late. Version 2 has a next version, so it stays as it was. The edit is saved as a copy.';
const ROUNDS = [
  { recipe: 'standard-base', version: 'standard-base-v2', name: 'Standard Base', label: 'the recorded steps' },
  { recipe: 'underbelly-light-base', version: 'underbelly-light-base-v2', name: 'Underbelly Light Base', label: 'the reply cut off' },
];

const rows = async (page, store) => (await readDb(page, [store])).stores[store] ?? [];
const sucrose = (version) => version?.rows?.find((row) => row.ingredientName === 'Sucrose')?.portions?.[0]?.grams ?? null;
const parentOn = async (page, id) => sucrose((await rows(page, 'versions')).find((row) => row.id === id));
const childOn = async (page, id) => (await rows(page, 'versions')).find((row) => row.parentVersionId === id) ?? null;
const lines = (page) => page.evaluate(() => [...document.querySelectorAll('tr')].filter((row) => /Sucrose/.test(row.textContent)).map((row) => row.textContent.replace(/\s+/g, ' ').trim()));

// The maker's own Next version of the version on screen: a name, a reason and no other change. Pressed on the page as
// it stands: opening the address again would be a check for changes.
async function nextVersion(page, round) {
  await page.getByRole('button', { name: 'Next version', exact: true }).click();
  await page.locator('textarea[aria-label="Why"]').waitFor();
  await page.getByLabel('Version name', { exact: true }).fill('made on the iPad');
  await page.locator('textarea[aria-label="Why"]').fill('nothing else is changed');
  await page.getByRole('button', { name: 'Save as new version', exact: true }).click();
  await poll(() => page.evaluate(() => location.pathname), (where) => !where.endsWith(round.version), 15000, 50);
}

// B's sends reach the store and no answer comes back; every later request of B fails until open() is called.
async function cutReplies(page) {
  let cut = false;
  const handler = async (route) => {
    if (route.request().method() === 'POST' && !cut) {
      cut = true;
      await route.fetch().catch(() => {});
      return route.abort('internetdisconnected');
    }
    return cut ? route.abort('internetdisconnected') : route.fallback();
  };
  await page.route('**/api/**', handler);
  return { wasCut: () => cut, open: () => page.unroute('**/api/**', handler) };
}

async function round(ctx, one, { cutOff }) {
  const { a, b, base, say } = ctx;
  const tag = (kind, line) => say(`${kind} ${one.label}: ${line}`);
  // Step 1: the iPad (B) shows the version and does not check for changes from here on.
  await openRecipe(b.page, base, one.recipe, one.version);
  await settled(b.page);
  const before = await parentOn(b.page, one.version);
  // Step 2: the Mac (A) changes it and presses Save over this version.
  await saveOverWithGrams(a.page, base, before + 1, { recipeId: one.recipe, versionId: one.version });
  const sent = await poll(() => rows(a.page, 'syncMeta').then((all) => sucrose(all.find((row) => row.key === `versions:${one.version}`)?.base)), (grams) => grams === before + 1, 20000);
  check(sent.ok && (await parentOn(b.page, one.version)) === before, tag('KEEP', 'A\'s change is at the store and B still holds the version as it was'), JSON.stringify([sent.value, await parentOn(b.page, one.version)]));

  // Step 3: on the iPad, Next version and Save as new version.
  const link = cutOff ? await cutReplies(b.page) : null;
  await nextVersion(b.page, one);
  if (cutOff) {
    await poll(async () => link.wasCut(), Boolean, 15000, 50);
    await sleep(6000); // the run's three tries end
    check((await parentOn(b.page, one.version)) === before, tag('LOSS', 'with the reply lost and the next version waiting, B still holds the parent as the maker saw it'), String(await parentOn(b.page, one.version)));
    console.log(tag('INFO', `B's bar while it waits: ${JSON.stringify((await readBar(b.page))?.words)}`));
    await link.open();
  }
  const landed = await poll(async () => {
    await nudge(b.page);
    await sleep(500);
    await nudge(a.page);
    await sleep(1000);
    const waiting = (await rows(b.page, 'syncMeta')).some((row) => row.sent || row.incoming);
    return !waiting && Boolean(await childOn(a.page, one.version)) && Boolean(await childOn(b.page, one.version));
  }, Boolean, 40000, 500);
  check(landed.ok, tag('KEEP', 'the next version is on both devices and nothing is left waiting'), '');
  console.log(tag('INFO', `notices, A then B: ${JSON.stringify([await readNotice(a.page), await readNotice(b.page)])}`));

  const child = await childOn(b.page, one.version);
  check(sucrose(child) === before, tag('KEEP', 'the next version holds the amounts the maker saw'), String(sucrose(child)));
  for (const [name, page] of [['A', a.page], ['B', b.page]]) {
    check((await parentOn(page, one.version)) === before, tag('LOSS', `${name}: the version it was made from is as the maker saw it`), String(await parentOn(page, one.version)));
    const kept = (await rows(page, 'kept')).filter((row) => row.id === one.version);
    check(kept.length === 1 && kept[0].why === 'late-child' && sucrose(kept[0].body) === before + 1, tag('LOSS', `${name}: A's change is kept once, as a copy`), JSON.stringify(kept.map((row) => [row.why, sucrose(row.body)])));

    await openRecipe(page, base, one.recipe, one.version);
    const shown = await lines(page);
    check(shown.some((line) => new RegExp(`\\b${before}\\s*g`).test(line)), tag('LOSS', `${name}: the old version's page shows ${before} g of sucrose`), JSON.stringify(shown));

    await openRecipe(page, base, one.recipe, child.id);
    await page.getByRole('button', { name: 'Show changes', exact: true }).first().click();
    await page.getByRole('button', { name: 'Hide changes', exact: true }).first().waitFor();
    const text = await bodyText(page);
    const changed = await page.evaluate(() => [...document.querySelectorAll('tr')].map((row) => row.textContent.replace(/\s+/g, ' ').trim()).filter((line) => /was .*now /.test(line)));
    check(changed.length === 0 && !new RegExp(`\\b${before + 1}\\s*g`).test(text), tag('LOSS', `${name}: Show changes on the next version lists no change of amounts`), JSON.stringify(changed));

    check((await waitBar(page, '1 thing to look at', 15000)).ok, tag('LOSS', `${name}: the bar says "1 thing to look at"`), JSON.stringify(await readBar(page)));
    await goThisDevice(page);
    const listed = await poll(() => bodyText(page), (words) => words.includes(LATE) && words.includes(`${one.name}, version 2`) && words.includes('Open version'), 6000);
    check(listed.ok, tag('LOSS', `${name}: To look at reads "${one.name}, version 2", "${LATE}", "Open version"`), JSON.stringify((listed.value ?? '').slice(-260)));
  }
  // Cleared on A and gone from both, so the next round's count starts at none.
  const clear = a.page.getByRole('button', { name: 'Clear', exact: true });
  await goThisDevice(a.page);
  if ((await clear.count()) > 0) await clear.first().click();
  const gone = await poll(async () => {
    await nudge(a.page);
    await sleep(500);
    await nudge(b.page);
    await sleep(500);
    return [(await readBar(a.page))?.words, (await readBar(b.page))?.words];
  }, (words) => words.every((word) => word === 'Up to date'), 20000, 500);
  check(gone.ok, tag('KEEP', 'after Clear both bars say "Up to date"'), JSON.stringify(gone.value));
}

for (const [engine, launcher, options] of ENGINES) {
  const entry = await startEntry(`${engine}-b6t`, DIST, await freePort());
  const browser = await launcher.launch(options);
  try {
    const { a, b } = await joinPair(browser, entry.base);
    const ctx = { a, b, base: entry.base, say: (line) => `${engine} ${line}` };
    await round(ctx, ROUNDS[0], { cutOff: false });
    await round(ctx, ROUNDS[1], { cutOff: true });
  } catch (error) {
    check(false, `${engine} KEEP probe threw`, error.stack ?? String(error));
  } finally {
    await browser.close().catch(() => {});
    await stopEntry(entry);
  }
}
const { passes: passed, failures: failed } = tally();
console.log(failed === 0 ? `PROBE PASS ${passed} checks` : `PROBE FAIL ${failed} lines, ${passed} passed`);
process.exit(failed === 0 ? 0 : 1);
